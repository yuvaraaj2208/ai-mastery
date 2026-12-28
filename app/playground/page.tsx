'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { PLAYGROUND_DAILY_LIMITS, isTrialExpired, type UserProfile, type UserTier } from '@/lib/access'

type PromptRun = {
  id: string
  prompt_title: string | null
  rendered_prompt: string
  output_text: string
  provider: string | null
  created_at: string
}

function extractVariables(text: string): string[] {
  const matches = text.match(/\[([^\[\]\n]{2,40})\]|\{\{([^{}\n]{2,40})\}\}/g) || []
  const cleaned = matches.map((m) => m.replace(/^\[|\]$|\{\{|\}\}/g, '').trim())
  return Array.from(new Set(cleaned))
}

function PlaygroundContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const promptIdParam = searchParams?.get('promptId')
  const promptTextParam = searchParams?.get('prompt')

  const [user, setUser] = useState<UserProfile | null>(null)
  const [token, setToken] = useState('')
  const [promptTitle, setPromptTitle] = useState('Custom AI Prompt')
  const [promptTemplate, setPromptTemplate] = useState(
    promptTextParam ||
      'Act as an expert [Role]. Create a step-by-step action plan for [Goal] tailored to [Target Audience] in a [Tone] tone.'
  )
  const [varValues, setVarValues] = useState<Record<string, string>>({})
  const [output, setOutput] = useState('')
  const [provider, setProvider] = useState('')
  const [remaining, setRemaining] = useState<number | null>(null)
  const [history, setHistory] = useState<PromptRun[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setToken(session.access_token)

      const { data: profile } = await supabase
        .from('users')
        .select('id, email, name, role, tier, trial_until, subscription_status')
        .eq('id', session.user.id)
        .single()
      if (profile) setUser(profile as UserProfile)

      if (promptIdParam) {
        const [{ data: item }, { data: detail }] = await Promise.all([
          supabase.from('content_items').select('title').eq('id', promptIdParam).single(),
          supabase.from('prompts_content').select('prompt_text').eq('content_id', promptIdParam).single(),
        ])
        if (item?.title) setPromptTitle(item.title)
        if (detail?.prompt_text) setPromptTemplate(detail.prompt_text)
      }

      const { data: runs } = await supabase
        .from('prompt_runs')
        .select('id, prompt_title, rendered_prompt, output_text, provider, created_at')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
        .limit(10)
      if (runs) setHistory(runs as PromptRun[])
    }
    load()
  }, [promptIdParam])

  const variables = useMemo(() => extractVariables(promptTemplate), [promptTemplate])

  const renderedPrompt = useMemo(() => {
    let result = promptTemplate
    for (const v of variables) {
      const val = varValues[v]?.trim()
      if (val) {
        result = result.split(`[${v}]`).join(val).split(`{{${v}}}`).join(val)
      }
    }
    return result
  }, [promptTemplate, variables, varValues])

  const handleRun = async () => {
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/playground/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: renderedPrompt,
          promptId: promptIdParam || undefined,
          promptTitle,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to execute prompt')
        return
      }
      setOutput(data.output)
      setProvider(data.provider)
      setRemaining(data.remainingToday)
      setHistory((prev) => [
        {
          id: String(Date.now()),
          prompt_title: promptTitle,
          rendered_prompt: renderedPrompt,
          output_text: data.output,
          provider: data.provider,
          created_at: new Date().toISOString(),
        },
        ...prev.slice(0, 9),
      ])
    } catch (err: any) {
      setError(err?.message || 'Network error')
    } finally {
      setLoading(false)
    }
  }

  const expired = isTrialExpired(user)
  const dailyLimit = PLAYGROUND_DAILY_LIMITS[(user?.tier as UserTier) || 'trial'] ?? 3

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold">⚡ Interactive AI Prompt Playground</h1>
            <p className="text-gray-400 text-sm mt-1">
              Fill in prompt variables and test them live without leaving AI Mastery.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg text-gray-300">
              Plan limit: {dailyLimit} runs/day
              {remaining !== null && ` · ${remaining} left today`}
            </span>
            <Link href="/library?type=prompt" className="bg-purple-600 hover:bg-purple-500 px-3.5 py-1.5 rounded-lg font-medium transition">
              Browse Prompts
            </Link>
          </div>
        </div>

        {expired && (
          <div className="mb-6 bg-red-900/30 border border-red-500/40 rounded-xl p-4 flex items-center justify-between">
            <p className="text-sm text-red-200">Your 7-day trial has ended. Upgrade to keep running prompts.</p>
            <Link href="/pricing" className="text-xs bg-cyan text-dark font-semibold px-4 py-2 rounded-lg">
              Upgrade Plan →
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Prompt Builder */}
          <div className="bg-white/3 border border-white/10 rounded-xl p-6 space-y-5">
            <div>
              <label className="block text-xs text-gray-400 mb-1.5">Prompt Title</label>
              <input
                type="text"
                value={promptTitle}
                onChange={(e) => setPromptTitle(e.target.value)}
                className="w-full bg-dark border border-white/10 rounded-lg px-3.5 py-2 text-sm focus:outline-none focus:border-cyan"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1.5">
                Prompt Template (use <code className="text-cyan">[Variable]</code> for dynamic fields)
              </label>
              <textarea
                rows={6}
                value={promptTemplate}
                onChange={(e) => setPromptTemplate(e.target.value)}
                className="w-full bg-dark border border-white/10 rounded-lg p-3.5 text-sm font-mono focus:outline-none focus:border-cyan"
              />
            </div>

            {variables.length > 0 && (
              <div className="space-y-3 bg-dark/60 border border-purple/20 rounded-lg p-4">
                <p className="text-xs font-semibold text-purple-300 uppercase tracking-wider">Fill Variables</p>
                {variables.map((v) => (
                  <div key={v}>
                    <label className="block text-xs text-gray-400 mb-1">{v}</label>
                    <input
                      type="text"
                      placeholder={`Enter ${v}...`}
                      value={varValues[v] || ''}
                      onChange={(e) => setVarValues((prev) => ({ ...prev, [v]: e.target.value }))}
                      className="w-full bg-[#0a0a0f] border border-white/10 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-cyan"
                    />
                  </div>
                ))}
              </div>
            )}

            {error && (
              <div className="bg-red-500/20 border border-red-500 text-red-200 p-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleRun}
              disabled={loading || expired}
              className="w-full bg-cyan hover:bg-cyan-dark text-dark font-bold py-3 rounded-lg transition disabled:opacity-50"
            >
              {loading ? 'Generating Response...' : '⚡ Run Prompt Live'}
            </button>
          </div>

          {/* Right: Output & History */}
          <div className="space-y-6">
            <div className="bg-white/3 border border-white/10 rounded-xl p-6 min-h-[280px] flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-semibold text-sm text-gray-300">
                  AI Output {provider && <span className="text-xs text-cyan ml-2">({provider})</span>}
                </h2>
                {output && (
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(output)
                      setCopied(true)
                      setTimeout(() => setCopied(false), 2000)
                    }}
                    className="text-xs bg-white/10 hover:bg-white/20 px-3 py-1 rounded-md transition"
                  >
                    {copied ? '✓ Copied' : 'Copy'}
                  </button>
                )}
              </div>
              <div className="flex-1 bg-dark rounded-lg p-4 text-sm text-gray-200 whitespace-pre-wrap leading-relaxed overflow-auto max-h-[420px]">
                {output || 'Your generated AI output will appear here.'}
              </div>
            </div>

            {history.length > 0 && (
              <div className="bg-white/3 border border-white/10 rounded-xl p-6">
                <h3 className="font-semibold text-sm text-gray-300 mb-3">Recent Runs</h3>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {history.map((run) => (
                    <button
                      key={run.id}
                      onClick={() => {
                        setPromptTemplate(run.rendered_prompt)
                        setOutput(run.output_text)
                        setProvider(run.provider || '')
                      }}
                      className="w-full text-left bg-dark hover:bg-white/5 border border-white/5 rounded-lg p-3 transition"
                    >
                      <div className="flex justify-between items-center text-xs text-gray-400 mb-1">
                        <span className="font-medium text-white truncate">{run.prompt_title || 'Prompt Run'}</span>
                        <span>{new Date(run.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-gray-500 truncate">{run.output_text}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PlaygroundPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center text-white">
          <div className="w-8 h-8 border-4 border-cyan border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PlaygroundContent />
    </Suspense>
  )
}

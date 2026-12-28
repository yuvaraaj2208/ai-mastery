'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { hasTierAccess, isTrialExpired, type UserProfile } from '@/lib/access'
import { trackContentAction } from '@/lib/tracking'
import PaywallBanner from '@/components/PaywallBanner'

export default function PromptDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [prompt, setPrompt] = useState<any>(null)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const fetchPrompt = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) { router.push('/login'); return }

        const { data: profile } = await supabase
          .from('users')
          .select('id, email, name, role, tier, trial_until, subscription_status')
          .eq('id', session.user.id)
          .single()
        if (profile) setUser(profile as UserProfile)

        const { data: promptData, error: promptError } = await supabase
          .from('content_items')
          .select('*')
          .eq('id', id)
          .single()
        if (promptError) throw promptError

        const { data: detailData, error: detailError } = await supabase
          .from('prompts_content')
          .select('*')
          .eq('content_id', id)
          .single()
        if (detailError) throw detailError

        setPrompt({ ...promptData, ...detailData })
        if (hasTierAccess(profile as UserProfile, promptData.tier_required)) {
          trackContentAction(session.user.id, 'prompt', id, 'view')
        }
      } catch (err) {
        setError('Failed to load prompt')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    if (id) fetchPrompt()
  }, [id])

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopied(true)
    trackContentAction(user?.id, 'prompt', id, 'copy')
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) return <div className="min-h-screen bg-dark text-white flex items-center justify-center">Loading...</div>
  if (error) return <div className="min-h-screen bg-dark text-white flex items-center justify-center text-red-400">{error}</div>
  if (!prompt) return <div className="min-h-screen bg-dark text-white flex items-center justify-center">Prompt not found</div>

  const allowed = hasTierAccess(user, prompt.tier_required)
  const expired = isTrialExpired(user)

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white">
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-dark/80 border-b border-purple/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <Link href="/library" className="text-cyan hover:text-cyan-dark">
            ← Back to Library
          </Link>
          {allowed && (
            <Link
              href={`/playground?promptId=${id}`}
              className="text-xs bg-cyan text-dark font-bold px-3.5 py-1.5 rounded-lg hover:bg-cyan-dark transition"
            >
              ⚡ Run in Playground
            </Link>
          )}
        </div>
      </nav>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10">
          <div className="inline-block bg-purple/20 text-purple-300 px-4 py-1.5 rounded-lg mb-4 text-sm">
            Prompt
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">{prompt.title}</h1>
          <p className="text-xl text-gray-400 mb-6">{prompt.description}</p>
          <div className="flex gap-3">
            <span className="bg-purple/20 text-purple-300 px-3 py-1 rounded text-sm">{prompt.difficulty}</span>
            <span className="bg-cyan/20 text-cyan px-3 py-1 rounded text-sm uppercase">{prompt.tier_required}</span>
          </div>
        </div>

        {!allowed ? (
          <PaywallBanner requiredTier={prompt.tier_required} trialExpired={expired} />
        ) : (
          <>
            <div className="bg-darker border-l-4 border-purple p-6 mb-8 rounded">
              <h2 className="text-lg font-bold mb-2">📌 Use Case</h2>
              <p className="text-gray-200">{prompt.use_case}</p>
            </div>

            <div className="bg-darker border-2 border-cyan p-8 mb-8 rounded-lg">
              <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
                <h2 className="text-2xl font-bold">💬 The Prompt</h2>
                <div className="flex gap-2">
                  <Link
                    href={`/playground?promptId=${id}`}
                    className="bg-purple hover:bg-purple-dark text-white font-semibold px-4 py-2 rounded transition text-sm"
                  >
                    ⚡ Run Live
                  </Link>
                  <button
                    onClick={() => copyToClipboard(prompt.prompt_text)}
                    className="bg-cyan hover:bg-cyan-dark text-dark font-bold px-4 py-2 rounded transition text-sm"
                  >
                    {copied ? '✓ Copied!' : 'Copy'}
                  </button>
                </div>
              </div>
              <p className="text-gray-200 font-mono whitespace-pre-wrap bg-black/50 p-4 rounded border border-cyan/20">
                {prompt.prompt_text}
              </p>
            </div>

            {prompt.example_input && (
              <div className="bg-darker border border-purple/20 p-8 mb-8 rounded-lg">
                <h2 className="text-2xl font-bold mb-4">📥 Example Input</h2>
                <p className="text-gray-300 font-mono whitespace-pre-wrap bg-black/50 p-4 rounded">
                  {prompt.example_input}
                </p>
              </div>
            )}

            {prompt.example_output && (
              <div className="bg-darker border border-purple/20 p-8 mb-8 rounded-lg">
                <h2 className="text-2xl font-bold mb-4">📤 Example Output</h2>
                <p className="text-gray-300 font-mono whitespace-pre-wrap bg-black/50 p-4 rounded">
                  {prompt.example_output}
                </p>
              </div>
            )}

            <div className="mb-8 space-y-4">
              <h2 className="text-2xl font-bold mb-4">🔄 Variations</h2>
              {[prompt.variation_1, prompt.variation_2, prompt.variation_3].map((v, idx) =>
                v ? (
                  <div key={idx} className="bg-darker border border-purple/20 p-6 rounded-lg">
                    <h3 className="font-bold text-purple-300 mb-2">Variation {idx + 1}</h3>
                    <p className="text-gray-300">{v}</p>
                  </div>
                ) : null
              )}
            </div>

            {prompt.tools_compatible && prompt.tools_compatible.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">🛠️ Works With</h2>
                <div className="flex flex-wrap gap-2">
                  {prompt.tools_compatible.map((tool: string) => (
                    <span key={tool} className="bg-purple/20 text-purple-300 px-4 py-2 rounded-lg">{tool}</span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

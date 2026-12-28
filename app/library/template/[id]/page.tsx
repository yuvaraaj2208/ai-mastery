'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { hasTierAccess, isTrialExpired, type UserProfile } from '@/lib/access'
import { trackContentAction } from '@/lib/tracking'
import PaywallBanner from '@/components/PaywallBanner'

export default function TemplateDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [template, setTemplate] = useState<any>(null)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchTemplate = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) { router.push('/login'); return }

        const { data: profile } = await supabase
          .from('users')
          .select('id, email, name, role, tier, trial_until, subscription_status')
          .eq('id', session.user.id)
          .single()
        if (profile) setUser(profile as UserProfile)

        const { data: templateData, error: templateError } = await supabase
          .from('content_items')
          .select('*')
          .eq('id', id)
          .single()
        if (templateError) throw templateError

        const { data: detailData, error: detailError } = await supabase
          .from('templates_content')
          .select('*')
          .eq('content_id', id)
          .single()
        if (detailError) throw detailError

        setTemplate({ ...templateData, ...detailData })
        if (hasTierAccess(profile as UserProfile, templateData.tier_required)) {
          trackContentAction(session.user.id, 'template', id, 'view')
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load template')
      } finally {
        setLoading(false)
      }
    }

    if (id) fetchTemplate()
  }, [id])

  const handleDownload = () => {
    if (!template) return
    trackContentAction(user?.id, 'template', id, 'download')

    const content = [
      `=== ${template.title?.toUpperCase() || 'TEMPLATE'} ===`,
      '',
      `DESCRIPTION:\n${template.description || 'N/A'}`,
      `TEMPLATE TYPE: ${template.template_type || 'N/A'}`,
      `TIME SAVED: ${template.time_saved || 'N/A'}`,
      '',
      "WHAT'S INCLUDED:",
      ...(template.included_elements?.length
        ? template.included_elements.map((item: string) => `- ${item}`)
        : ['N/A']),
      '',
      'USE CASES:',
      ...(template.use_cases?.length
        ? template.use_cases.map((u: string) => `- ${u}`)
        : ['N/A']),
      '',
      `CUSTOMIZATION LEVEL: ${template.customization_level || 'Easy'}`,
      `Downloaded from AI Mastery (${new Date().toLocaleDateString()})`,
    ].join('\n')

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${template.title?.replace(/\s+/g, '-').toLowerCase() || 'template'}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="min-h-screen bg-dark text-white flex items-center justify-center">Loading template...</div>
  if (error) return <div className="min-h-screen bg-dark text-white flex items-center justify-center text-red-400">{error}</div>
  if (!template) return <div className="min-h-screen bg-dark text-white flex items-center justify-center">Template not found</div>

  const allowed = hasTierAccess(user, template.tier_required)
  const expired = isTrialExpired(user)

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white">
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-dark/80 border-b border-purple/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link href="/library" className="text-cyan hover:text-cyan-dark">
            ← Back to Library
          </Link>
        </div>
      </nav>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10">
          <div className="inline-block bg-cyan/20 text-cyan px-4 py-1.5 rounded-lg mb-4 text-sm">
            Template
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">{template.title}</h1>
          <p className="text-xl text-gray-400 mb-6">{template.description}</p>
          <div className="flex gap-3">
            <span className="bg-cyan/20 text-cyan px-3 py-1 rounded text-sm">{template.difficulty_to_use || 'Easy'}</span>
            <span className="bg-cyan/20 text-cyan px-3 py-1 rounded text-sm uppercase">{template.tier_required || 'Basic'}</span>
          </div>
        </div>

        {!allowed ? (
          <PaywallBanner requiredTier={template.tier_required} trialExpired={expired} />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
              <div className="bg-darker border border-purple/20 p-6 rounded-lg">
                <h3 className="text-sm text-gray-400 mb-2">Template Type</h3>
                <p className="text-2xl font-bold">{template.template_type || 'Template'}</p>
              </div>
              <div className="bg-darker border border-purple/20 p-6 rounded-lg">
                <h3 className="text-sm text-gray-400 mb-2">Time Saved</h3>
                <p className="text-2xl font-bold text-cyan">{template.time_saved || '5+ hours'}</p>
              </div>
            </div>

            {template.use_cases?.length > 0 && (
              <div className="bg-darker border-l-4 border-cyan p-6 mb-8 rounded">
                <h2 className="text-lg font-bold mb-4">📌 Perfect For</h2>
                <ul className="space-y-2">
                  {template.use_cases.map((useCase: string, idx: number) => (
                    <li key={idx} className="flex gap-3">
                      <span className="text-cyan">✓</span>
                      <span>{useCase}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {template.included_elements?.length > 0 && (
              <div className="mb-10">
                <h2 className="text-2xl font-bold mb-6">📦 What&apos;s Included</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {template.included_elements.map((element: string, idx: number) => (
                    <div key={idx} className="bg-darker border border-cyan/20 p-4 rounded-lg flex gap-3">
                      <span className="text-cyan text-xl">📋</span>
                      <span>{element}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="bg-gradient-to-r from-cyan to-purple p-1 rounded-lg mb-10">
              <div className="bg-dark p-10 rounded-lg text-center">
                <h3 className="text-2xl font-bold mb-3">Ready to use this template?</h3>
                <p className="text-gray-400 mb-6">Download and customize for your workflow.</p>
                <button
                  onClick={handleDownload}
                  className="inline-block bg-cyan hover:bg-cyan-dark text-dark font-bold px-8 py-3 rounded-lg transition"
                >
                  📥 Download Template
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

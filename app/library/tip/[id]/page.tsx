'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { hasTierAccess, isTrialExpired, type UserProfile } from '@/lib/access'
import { trackContentAction } from '@/lib/tracking'
import PaywallBanner from '@/components/PaywallBanner'

export default function TipDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [tip, setTip] = useState<any>(null)
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchTip = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) { router.push('/login'); return }

        const { data: profile } = await supabase
          .from('users')
          .select('id, email, name, role, tier, trial_until, subscription_status')
          .eq('id', session.user.id)
          .single()
        if (profile) setUser(profile as UserProfile)

        const { data: tipData, error: tipError } = await supabase
          .from('content_items')
          .select('*')
          .eq('id', id)
          .single()
        if (tipError) throw tipError

        const { data: detailData, error: detailError } = await supabase
          .from('tips_content')
          .select('*')
          .eq('content_id', id)
          .single()
        if (detailError) throw detailError

        setTip({ ...tipData, ...detailData })
        if (hasTierAccess(profile as UserProfile, tipData.tier_required)) {
          trackContentAction(session.user.id, 'tip', id, 'view')
        }
      } catch (err) {
        setError('Failed to load tip')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    if (id) fetchTip()
  }, [id])

  if (loading) return <div className="min-h-screen bg-dark text-white flex items-center justify-center">Loading...</div>
  if (error) return <div className="min-h-screen bg-dark text-white flex items-center justify-center text-red-400">{error}</div>
  if (!tip) return <div className="min-h-screen bg-dark text-white flex items-center justify-center">Tip not found</div>

  const allowed = hasTierAccess(user, tip.tier_required)
  const expired = isTrialExpired(user)

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white">
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-dark/80 border-b border-purple/20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <Link href="/library" className="text-cyan hover:text-cyan-dark">
            ← Back to Library
          </Link>
          <div className="text-sm text-gray-400">{tip.reading_time}</div>
        </div>
      </nav>

      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-10">
          <div className="inline-block bg-cyan/20 text-cyan px-4 py-1.5 rounded-lg mb-4 text-sm">
            AI Tip
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">{tip.title}</h1>
          <p className="text-xl text-gray-400 mb-6">{tip.description}</p>
          <div className="flex gap-3">
            <span className="bg-purple/20 text-purple-300 px-3 py-1 rounded text-sm">{tip.difficulty}</span>
            <span className="bg-cyan/20 text-cyan px-3 py-1 rounded text-sm uppercase">{tip.tier_required}</span>
          </div>
        </div>

        {!allowed ? (
          <PaywallBanner requiredTier={tip.tier_required} trialExpired={expired} />
        ) : (
          <>
            <div className="bg-darker border-l-4 border-cyan p-6 mb-8 rounded">
              <h2 className="text-lg font-bold mb-2">🎯 The Hook</h2>
              <p className="text-lg text-gray-200">{tip.hook}</p>
            </div>

            <div className="bg-darker border-l-4 border-purple p-6 mb-8 rounded">
              <h2 className="text-lg font-bold mb-2">💡 Key Insight</h2>
              <p className="text-lg text-gray-200">{tip.key_insight}</p>
            </div>

            <div className="bg-darker border border-purple/20 p-8 mb-8 rounded-lg">
              <h2 className="text-2xl font-bold mb-4">📖 Full Content</h2>
              <p className="text-gray-300 leading-relaxed whitespace-pre-wrap">{tip.full_text}</p>
            </div>

            <div className="mb-8 space-y-4">
              <h2 className="text-2xl font-bold mb-4">🎯 Steps</h2>
              {[tip.step_1, tip.step_2, tip.step_3].map((step, i) =>
                step ? (
                  <div key={i} className="bg-darker border border-purple/20 p-4 rounded-lg">
                    <h3 className="font-bold text-cyan mb-2">Step {i + 1}</h3>
                    <p className="text-gray-300">{step}</p>
                  </div>
                ) : null
              )}
            </div>

            {tip.example_text && (
              <div className="bg-darker border border-purple/20 p-8 mb-8 rounded-lg">
                <h2 className="text-2xl font-bold mb-4">📋 Example</h2>
                <p className="text-gray-300 font-mono whitespace-pre-wrap">{tip.example_text}</p>
              </div>
            )}

            {tip.tools_mentioned && tip.tools_mentioned.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4">🛠️ Tools Mentioned</h2>
                <div className="flex flex-wrap gap-2">
                  {tip.tools_mentioned.map((tool: string) => (
                    <span key={tool} className="bg-cyan/20 text-cyan px-4 py-2 rounded-lg">{tool}</span>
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

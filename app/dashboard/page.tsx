'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { getTrialDaysLeft, isAdminOrEditor, isTrialExpired, type UserProfile } from '@/lib/access'

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<UserProfile | null>(null)
  const [counts, setCounts] = useState({ tips: 0, prompts: 0, templates: 0 })
  const [activeTab, setActiveTab] = useState<'library' | 'courses' | 'playground'>('library')

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }

      const [{ data: profile }, { count: tipCount }, { count: promptCount }, { count: templateCount }] =
        await Promise.all([
          supabase
            .from('users')
            .select('id, email, name, role, tier, trial_until, subscription_status')
            .eq('id', session.user.id)
            .single(),
          supabase.from('content_items').select('*', { count: 'exact', head: true }).eq('content_status', 'published').eq('content_type', 'tip'),
          supabase.from('content_items').select('*', { count: 'exact', head: true }).eq('content_status', 'published').eq('content_type', 'prompt'),
          supabase.from('content_items').select('*', { count: 'exact', head: true }).eq('content_status', 'published').eq('content_type', 'template'),
        ])

      if (profile) setUser(profile as UserProfile)
      setCounts({
        tips: tipCount ?? 0,
        prompts: promptCount ?? 0,
        templates: templateCount ?? 0,
      })
    }
    load()
  }, [])

  const tier = user?.tier ?? 'trial'
  const expired = isTrialExpired(user)
  const daysLeft = getTrialDaysLeft(user?.trial_until)

  const contentCategories = [
    { name: 'Tips',          icon: '💡', count: `${counts.tips} items`,      href: '/library?type=tip'      },
    { name: 'Prompts',       icon: '🤖', count: `${counts.prompts} items`,   href: '/library?type=prompt'   },
    { name: 'Templates',     icon: '📄', count: `${counts.templates} items`, href: '/library?type=template' },
    { name: 'AI Playground', icon: '⚡', count: 'Run Prompts Live',          href: '/playground'            },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-2">
              {user ? `Welcome, ${user.name || user.email.split('@')[0]}! 👋` : 'Welcome! 👋'}
            </h1>
            <p className="text-gray-400">
              {tier === 'vip'
                ? 'You have full VIP access to all content, Playground, and Micro-Courses.'
                : tier === 'pro'
                ? 'You have Pro access. Upgrade to VIP for maximum AI limits and priority support.'
                : tier === 'basic'
                ? 'You are on the Basic plan. Upgrade to Pro for Micro-Courses & 50 daily Playground runs.'
                : expired
                ? 'Your 7-day free trial has ended. Upgrade to restore full access.'
                : `You are on a 7-day free trial (${daysLeft} day${daysLeft === 1 ? '' : 's'} remaining).`}
            </p>
          </div>
          <div className="flex gap-3">
            {isAdminOrEditor(user?.role) && (
              <Link href="/admin" className="text-sm bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg font-medium transition">
                🛠️ Admin CMS
              </Link>
            )}
            {tier !== 'vip' && (
              <Link href="/pricing" className="text-sm bg-purple-600 hover:bg-purple-500 px-4 py-2 rounded-lg font-medium transition">
                Upgrade Plan →
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {contentCategories.map((cat) => (
            <Link
              key={cat.name}
              href={cat.href}
              className="bg-darker border border-purple/20 hover:border-cyan/50 rounded-xl p-6 text-center transition"
            >
              <div className="text-4xl mb-3">{cat.icon}</div>
              <h3 className="font-bold mb-1">{cat.name}</h3>
              <p className="text-cyan text-sm">{cat.count}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex gap-6 border-b border-purple/20 mb-8">
          <button
            onClick={() => setActiveTab('library')}
            className={`pb-4 font-semibold ${activeTab === 'library' ? 'border-b-2 border-cyan text-cyan' : 'text-gray-400'}`}
          >
            📚 Content Library
          </button>
          <button
            onClick={() => setActiveTab('courses')}
            className={`pb-4 font-semibold ${activeTab === 'courses' ? 'border-b-2 border-cyan text-cyan' : 'text-gray-400'}`}
          >
            🎓 Micro-Courses
          </button>
          <button
            onClick={() => setActiveTab('playground')}
            className={`pb-4 font-semibold ${activeTab === 'playground' ? 'border-b-2 border-cyan text-cyan' : 'text-gray-400'}`}
          >
            ⚡ AI Playground
          </button>
        </div>

        {activeTab === 'library' && (
          <div className="bg-darker border border-purple/20 rounded-xl p-8">
            <h2 className="text-2xl font-bold mb-2">📚 Content Library</h2>
            <p className="text-gray-400 mb-6">
              Browse {counts.tips + counts.prompts + counts.templates} published AI tips, prompts, and templates—automatically updated every 3 days.
            </p>
            <Link
              href="/library"
              className="inline-block bg-purple-600 hover:bg-purple-500 text-white px-6 py-3 rounded-lg font-semibold transition"
            >
              Browse Full Library →
            </Link>
          </div>
        )}

        {activeTab === 'courses' && (
          <div className="bg-darker border border-purple/20 rounded-xl p-8">
            <h2 className="text-2xl font-bold mb-2">🎓 Interactive Micro-Courses</h2>
            <p className="text-gray-400 mb-6">
              Zero-video, step-by-step AI playbooks with checklists, quizzes, and live Playground exercises.
            </p>
            <Link
              href="/courses"
              className="inline-block bg-cyan hover:bg-cyan-dark text-dark px-6 py-3 rounded-lg font-semibold transition"
            >
              Start Learning →
            </Link>
          </div>
        )}

        {activeTab === 'playground' && (
          <div className="bg-darker border border-purple/20 rounded-xl p-8">
            <h2 className="text-2xl font-bold mb-2">⚡ Interactive AI Prompt Playground</h2>
            <p className="text-gray-400 mb-6">
              Fill in prompt variables and run any prompt live inside AI Mastery.
            </p>
            <Link
              href="/playground"
              className="inline-block bg-cyan hover:bg-cyan-dark text-dark px-6 py-3 rounded-lg font-semibold transition"
            >
              Launch Playground →
            </Link>
          </div>
        )}
      </section>
    </div>
  )
}

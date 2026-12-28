'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

type ViewRow = {
  content_type: string | null
  action: string | null
  viewed_at: string
}

function computeDayStreak(dates: string[]): number {
  if (dates.length === 0) return 0
  const days = Array.from(new Set(dates.map((d) => d.slice(0, 10)))).sort().reverse()
  let streak = 0
  const cursor = new Date()
  for (let i = 0; i < days.length; i++) {
    const expected = new Date(cursor)
    expected.setUTCDate(expected.getUTCDate() - i)
    const expStr = expected.toISOString().slice(0, 10)
    if (days[i] === expStr) {
      streak++
    } else if (i === 0) {
      // Allow streak to start from yesterday if no activity yet today
      const yest = new Date(cursor)
      yest.setUTCDate(yest.getUTCDate() - 1)
      if (days[0] === yest.toISOString().slice(0, 10)) {
        streak++
      } else {
        break
      }
    } else {
      break
    }
  }
  return streak
}

export default function AnalyticsDashboard() {
  const router = useRouter()
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'all'>('month')
  const [views, setViews] = useState<ViewRow[]>([])
  const [bookmarkCount, setBookmarkCount] = useState(0)
  const [lessonsDone, setLessonsDone] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }

      const [{ data: viewRows }, { count: bmCount }, { count: lessonCount }] = await Promise.all([
        supabase
          .from('content_views')
          .select('content_type, action, viewed_at')
          .eq('user_id', session.user.id)
          .order('viewed_at', { ascending: false }),
        supabase
          .from('bookmarks')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', session.user.id),
        supabase
          .from('user_course_progress')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', session.user.id),
      ])

      setViews((viewRows as ViewRow[]) ?? [])
      setBookmarkCount(bmCount ?? 0)
      setLessonsDone(lessonCount ?? 0)
      setLoading(false)
    }
    load()
  }, [])

  const cutoff = new Date()
  if (timeRange === 'week') cutoff.setDate(cutoff.getDate() - 7)
  else if (timeRange === 'month') cutoff.setDate(cutoff.getDate() - 30)
  else cutoff.setFullYear(2000)

  const filtered = views.filter((v) => new Date(v.viewed_at) >= cutoff)
  const itemsViewed = filtered.filter((v) => v.action === 'view' || !v.action).length
  const promptsCopied = filtered.filter((v) => v.action === 'copy').length
  const templatesDownloaded = filtered.filter((v) => v.action === 'download').length
  const playgroundRuns = filtered.filter((v) => v.action === 'playground_run').length
  const streak = computeDayStreak(views.map((v) => v.viewed_at))

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center text-white">
        <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
          <div>
            <h1 className="text-3xl font-bold">📊 Your Learning Analytics</h1>
            <p className="text-gray-400 text-sm mt-1">Real-time tracking of your AI Mastery progress.</p>
          </div>
          <div className="flex bg-white/5 border border-white/10 rounded-lg p-1">
            {(['week', 'month', 'all'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize transition ${
                  timeRange === r ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {r === 'all' ? 'All Time' : `Last ${r}`}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="bg-gradient-to-br from-purple/30 to-purple/10 border border-purple/40 rounded-xl p-6">
            <div className="text-4xl font-bold mb-1">{itemsViewed}</div>
            <p className="text-gray-300 text-sm">Items Viewed</p>
          </div>
          <div className="bg-gradient-to-br from-cyan/30 to-cyan/10 border border-cyan/40 rounded-xl p-6">
            <div className="text-4xl font-bold mb-1">{playgroundRuns}</div>
            <p className="text-gray-300 text-sm">AI Playground Runs</p>
          </div>
          <div className="bg-gradient-to-br from-blue-500/20 to-blue-500/5 border border-blue-500/30 rounded-xl p-6">
            <div className="text-4xl font-bold mb-1">{promptsCopied + templatesDownloaded}</div>
            <p className="text-gray-300 text-sm">Copies & Downloads</p>
          </div>
          <div className="bg-gradient-to-br from-orange-500/25 to-orange-500/5 border border-orange-500/30 rounded-xl p-6">
            <div className="text-4xl font-bold mb-1">{streak} 🔥</div>
            <p className="text-gray-300 text-sm">Day Learning Streak</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white/3 border border-white/10 rounded-xl p-6">
            <h2 className="font-semibold text-lg mb-4">Vault & Courses</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-white/5">
                <span className="text-gray-400">Saved Bookmarks</span>
                <span className="font-semibold">{bookmarkCount}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-white/5">
                <span className="text-gray-400">Course Lessons Completed</span>
                <span className="font-semibold">{lessonsDone}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-gray-400">Prompts Copied</span>
                <span className="font-semibold">{promptsCopied}</span>
              </div>
            </div>
          </div>

          <div className="bg-white/3 border border-white/10 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-semibold text-lg mb-2">Keep Your Streak Alive</h2>
              <p className="text-sm text-gray-400 mb-6">
                Explore new AI tips, run a prompt in the Playground, or complete a micro-course lesson today.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/library" className="bg-purple-600 hover:bg-purple-500 px-4 py-2 rounded-lg text-sm font-medium transition">
                Browse Library
              </Link>
              <Link href="/playground" className="bg-cyan hover:bg-cyan-dark text-dark px-4 py-2 rounded-lg text-sm font-semibold transition">
                Open Playground
              </Link>
              <Link href="/courses" className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-sm font-medium transition">
                Micro-Courses
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

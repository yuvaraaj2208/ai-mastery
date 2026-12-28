'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function AdminPage() {
  const router = useRouter()
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(true)
  const [forbidden, setForbidden] = useState(false)
  const [data, setData] = useState<any>(null)
  const [cronRunning, setCronRunning] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')

  const [newItem, setNewItem] = useState({
    content_type: 'prompt',
    title: '',
    description: '',
    difficulty: 'beginner',
    tier_required: 'basic',
    body_text: '',
  })

  async function loadOverview(accessToken: string) {
    const res = await fetch('/api/admin/overview', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (res.status === 403 || res.status === 401) {
      setForbidden(true)
      setLoading(false)
      return
    }
    const json = await res.json()
    setData(json)
    setLoading(false)
  }

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) { router.push('/login'); return }
      setToken(session.access_token)
      await loadOverview(session.access_token)
    }
    init()
  }, [])

  async function triggerContentDrop() {
    setCronRunning(true)
    setStatusMsg('')
    try {
      const res = await fetch('/api/cron/generate-content', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const json = await res.json()
      if (!res.ok) {
        setStatusMsg(`Error: ${json.error}`)
      } else {
        setStatusMsg(`Generated ${json.inserted?.length ?? 0} new items via ${json.provider}!`)
        await loadOverview(token)
      }
    } catch (err: any) {
      setStatusMsg(`Error: ${err.message}`)
    } finally {
      setCronRunning(false)
    }
  }

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault()
    setStatusMsg('')
    const res = await fetch('/api/admin/overview', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(newItem),
    })
    const json = await res.json()
    if (res.ok) {
      setStatusMsg('Published new item!')
      setNewItem({ content_type: 'prompt', title: '', description: '', difficulty: 'beginner', tier_required: 'basic', body_text: '' })
      await loadOverview(token)
    } else {
      setStatusMsg(`Error: ${json.error}`)
    }
  }

  async function updateUser(userId: string, field: 'role' | 'tier', value: string) {
    const res = await fetch('/api/admin/overview', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ userId, [field]: value }),
    })
    if (res.ok) await loadOverview(token)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center text-white">
        <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (forbidden) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center text-white p-6">
        <div className="bg-white/5 border border-red-500/30 rounded-xl p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold mb-2">Admin Access Required</h1>
          <p className="text-sm text-gray-400">Your account does not have admin or editor permissions.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">🛠️ Admin CMS & Content Engine</h1>
            <p className="text-gray-400 text-sm mt-1">Manage users, publish content, and monitor 3-day automated drops.</p>
          </div>
          <button
            onClick={triggerContentDrop}
            disabled={cronRunning}
            className="bg-cyan hover:bg-cyan-dark text-dark font-bold px-5 py-2.5 rounded-lg text-sm transition disabled:opacity-50"
          >
            {cronRunning ? 'Generating Content...' : '⚡ Run Self-Learning Drop Now'}
          </button>
        </div>

        {statusMsg && (
          <div className="bg-purple-900/30 border border-purple-500/40 rounded-lg px-4 py-3 text-sm text-purple-200">
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white/3 border border-white/10 rounded-xl p-6">
            <p className="text-xs text-gray-400">Total Users</p>
            <p className="text-3xl font-bold mt-1">{data?.metrics?.totalUsers ?? 0}</p>
          </div>
          <div className="bg-white/3 border border-white/10 rounded-xl p-6">
            <p className="text-xs text-gray-400">Active Paid Subscriptions</p>
            <p className="text-3xl font-bold text-cyan mt-1">{data?.metrics?.activePaid ?? 0}</p>
          </div>
          <div className="bg-white/3 border border-white/10 rounded-xl p-6">
            <p className="text-xs text-gray-400">Published Library Items</p>
            <p className="text-3xl font-bold text-purple-400 mt-1">{data?.metrics?.totalContent ?? 0}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Publish Form */}
          <form onSubmit={handlePublish} className="bg-white/3 border border-white/10 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold">Publish New Content</h2>
            <div className="grid grid-cols-3 gap-3">
              <select
                value={newItem.content_type}
                onChange={(e) => setNewItem({ ...newItem, content_type: e.target.value })}
                className="bg-dark border border-white/10 rounded-lg px-3 py-2 text-sm"
              >
                <option value="tip">Tip</option>
                <option value="prompt">Prompt</option>
                <option value="template">Template</option>
              </select>
              <select
                value={newItem.tier_required}
                onChange={(e) => setNewItem({ ...newItem, tier_required: e.target.value })}
                className="bg-dark border border-white/10 rounded-lg px-3 py-2 text-sm"
              >
                <option value="basic">Basic</option>
                <option value="pro">Pro</option>
                <option value="vip">VIP</option>
              </select>
              <select
                value={newItem.difficulty}
                onChange={(e) => setNewItem({ ...newItem, difficulty: e.target.value })}
                className="bg-dark border border-white/10 rounded-lg px-3 py-2 text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Title"
              required
              value={newItem.title}
              onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
              className="w-full bg-dark border border-white/10 rounded-lg px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Short description"
              value={newItem.description}
              onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
              className="w-full bg-dark border border-white/10 rounded-lg px-3 py-2 text-sm"
            />
            <textarea
              rows={4}
              placeholder="Full tip content / prompt text / template body..."
              required
              value={newItem.body_text}
              onChange={(e) => setNewItem({ ...newItem, body_text: e.target.value })}
              className="w-full bg-dark border border-white/10 rounded-lg p-3 text-sm"
            />
            <button type="submit" className="bg-purple-600 hover:bg-purple-500 px-5 py-2 rounded-lg text-sm font-semibold transition">
              Publish Item
            </button>
          </form>

          {/* Automated Engine Logs */}
          <div className="bg-white/3 border border-white/10 rounded-xl p-6">
            <h2 className="text-lg font-semibold mb-4">3-Day Auto-Content Engine Logs</h2>
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {(data?.agentLogs || []).length === 0 ? (
                <p className="text-sm text-gray-500">No automated runs logged yet.</p>
              ) : (
                data.agentLogs.map((log: any) => (
                  <div key={log.id} className="bg-dark border border-white/5 rounded-lg p-3 text-xs">
                    <div className="flex justify-between text-gray-400 mb-1">
                      <span className="font-semibold text-cyan">{log.agent_name}</span>
                      <span>{new Date(log.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-gray-300">
                      Status: {log.status} · Inserted: {log.result?.insertedCount ?? 0} items
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white/3 border border-white/10 rounded-xl p-6 overflow-x-auto">
          <h2 className="text-lg font-semibold mb-4">Recent Members & RBAC</h2>
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 border-b border-white/10">
              <tr>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Tier</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(data?.users || []).map((u: any) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4">{u.email}</td>
                  <td className="py-2.5 pr-4 text-gray-300">{u.name || '—'}</td>
                  <td className="py-2.5 pr-4">
                    <select
                      value={u.role || 'user'}
                      onChange={(e) => updateUser(u.id, 'role', e.target.value)}
                      className="bg-dark border border-white/10 rounded px-2 py-1 text-xs"
                    >
                      <option value="user">user</option>
                      <option value="editor">editor</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-2.5 pr-4">
                    <select
                      value={u.tier || 'trial'}
                      onChange={(e) => updateUser(u.id, 'tier', e.target.value)}
                      className="bg-dark border border-white/10 rounded px-2 py-1 text-xs"
                    >
                      <option value="trial">trial</option>
                      <option value="basic">basic</option>
                      <option value="pro">pro</option>
                      <option value="vip">vip</option>
                    </select>
                  </td>
                  <td className="py-2.5 text-xs text-gray-400">{u.subscription_status || 'trialing'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { PRICING_PLANS } from '@/lib/access'

export default function SignUpPage() {
  const router = useRouter()
  const [step, setStep] = useState<'form' | 'pricing'>('form')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!formData.name || !formData.email || !formData.password) {
      setError('Please fill all fields')
      return
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }

    setLoading(true)
    try {
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          password: formData.password,
        }),
      })

      const data = await response.json()
      if (!response.ok) {
        setError(data.error || 'Signup failed')
        return
      }

      // Sign in on client immediately so session is active for dashboard/checkout
      await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      })

      setStep('pricing')
    } catch (err) {
      setError('Something went wrong. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white">
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-dark/80 border-b border-purple/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-bold">
            <span className="text-cyan">AI</span> Mastery
          </Link>
          <Link href="/login" className="hover:text-cyan transition text-sm">
            Already have an account? Login
          </Link>
        </div>
      </nav>

      {step === 'form' ? (
        <section className="min-h-[calc(100vh-70px)] flex items-center justify-center px-4 py-16">
          <div className="w-full max-w-md">
            <div className="bg-darker border border-purple/20 rounded-xl p-8">
              <h1 className="text-3xl font-bold mb-2">Start Your 7-Day Free Trial</h1>
              <p className="text-gray-400 mb-8">No credit card required. Instant access to AI Mastery.</p>

              {error && (
                <div className="bg-red-500/20 border border-red-500 text-red-200 p-4 rounded-lg mb-6 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSignUp} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Full Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-dark border border-purple/20 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:border-cyan focus:outline-none"
                    placeholder="Sarah Johnson"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Email Address</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-dark border border-purple/20 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:border-cyan focus:outline-none"
                    placeholder="sarah@example.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Password</label>
                  <input
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full bg-dark border border-purple/20 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:border-cyan focus:outline-none"
                    placeholder="••••••••"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Confirm Password</label>
                  <input
                    type="password"
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    className="w-full bg-dark border border-purple/20 rounded-lg px-4 py-2.5 text-white placeholder-gray-500 focus:border-cyan focus:outline-none"
                    placeholder="••••••••"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-cyan hover:bg-cyan-dark text-dark font-semibold py-2.5 rounded-lg transition disabled:opacity-50"
                >
                  {loading ? 'Starting Trial...' : 'Start 7-Day Free Trial'}
                </button>
              </form>
            </div>
          </div>
        </section>
      ) : (
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-block bg-green-500/20 text-green-300 border border-green-500/30 px-4 py-1.5 rounded-full text-sm font-medium mb-4">
              Your 7-day free trial is active!
            </div>
            <h1 className="text-4xl font-bold mb-3">Choose a Plan or Explore Free</h1>
            <p className="text-gray-400 mb-6">Upgrade now for full Pro/VIP access, or jump straight into your dashboard.</p>
            <button
              onClick={() => router.push('/dashboard')}
              className="bg-white/10 hover:bg-white/20 border border-white/20 text-white px-6 py-2.5 rounded-lg font-medium transition"
            >
              Continue to Free Trial Dashboard →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {PRICING_PLANS.map((plan) => (
              <div
                key={plan.tier}
                className={`rounded-xl p-8 transition ${
                  plan.highlighted
                    ? 'bg-gradient-to-b from-purple/30 to-purple/10 border-2 border-cyan shadow-2xl'
                    : 'bg-darker border border-purple/20 hover:border-cyan/50'
                }`}
              >
                {plan.highlighted && <div className="text-cyan text-xs font-semibold mb-3">MOST POPULAR</div>}
                <h3 className="text-2xl font-bold mb-1">{plan.name}</h3>
                <p className="text-gray-400 mb-6 text-sm">{plan.description}</p>
                <div className="mb-6">
                  <div className="text-5xl font-bold">
                    ${plan.monthlyPrice}
                    <span className="text-lg text-gray-400">/month</span>
                  </div>
                </div>
                <button
                  onClick={() => router.push(`/checkout?tier=${plan.tier}&cycle=monthly`)}
                  className={`w-full py-3 rounded-lg font-semibold mb-8 transition ${
                    plan.highlighted ? 'bg-cyan text-dark hover:bg-cyan-dark' : 'bg-purple hover:bg-purple-dark'
                  }`}
                >
                  Choose {plan.name}
                </button>
                <div className="space-y-3">
                  {plan.features.map((feature, idx) => (
                    <div key={idx} className="flex gap-3 text-sm">
                      <span className="text-cyan">✓</span>
                      <span className="text-gray-300">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

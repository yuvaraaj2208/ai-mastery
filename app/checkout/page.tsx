'use client'

import { Suspense, useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { PRICING_PLANS, TIER_RANK, type BillingCycle, type UserTier } from '@/lib/access'

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tierParam = (searchParams?.get('tier') || 'pro').toLowerCase()
  const cycleParam = searchParams?.get('cycle') === 'annual' ? 'annual' : 'monthly'

  const [billingCycle, setBillingCycle] = useState<BillingCycle>(cycleParam)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [accessToken, setAccessToken] = useState('')
  const [userEmail, setUserEmail] = useState('')

  const selectedPlan = PRICING_PLANS.find((p) => p.tier === tierParam) || PRICING_PLANS[1]

  useEffect(() => {
    async function loadUser() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push(`/login?redirect=/checkout?tier=${selectedPlan.tier}&cycle=${billingCycle}`)
        return
      }
      setAccessToken(session.access_token)
      setUserEmail(session.user.email ?? '')

      const { data } = await supabase
        .from('users')
        .select('tier, subscription_status')
        .eq('id', session.user.id)
        .single()

      if (
        data &&
        data.subscription_status === 'active' &&
        (TIER_RANK[data.tier as UserTier] ?? 0) >= TIER_RANK[selectedPlan.tier]
      ) {
        router.push('/pricing')
      }
    }
    loadUser()
  }, [])

  const handleDodoCheckout = async () => {
    if (!accessToken) {
      setError('Session expired. Please log in again.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/dodo/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          tier: selectedPlan.tier,
          billingCycle,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.checkoutUrl) {
        setError(data.error || 'Failed to initialize Dodo checkout.')
        setLoading(false)
        return
      }
      window.location.href = data.checkoutUrl
    } catch (err: any) {
      setError(err?.message || 'Something went wrong')
      setLoading(false)
    }
  }

  const price = billingCycle === 'annual' ? selectedPlan.annualPrice : selectedPlan.monthlyPrice

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white">
      <section className="min-h-screen flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md">
          <div className="bg-darker border border-purple/20 rounded-xl p-8 shadow-2xl">
            <h1 className="text-3xl font-bold mb-2">Complete Your Upgrade</h1>
            <p className="text-gray-400 text-sm mb-6">
              Secure global checkout powered by <span className="text-cyan font-medium">Dodo Payments</span>
              {userEmail ? ` · ${userEmail}` : ''}
            </p>

            {error && (
              <div className="bg-red-500/20 border border-red-500 text-red-200 p-4 rounded-lg mb-6 text-sm">
                {error}
              </div>
            )}

            <div className="flex items-center gap-2 mb-6 bg-dark border border-purple/20 rounded-lg p-1">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition ${
                  billingCycle === 'monthly' ? 'bg-purple text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Monthly (${selectedPlan.monthlyPrice}/mo)
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`flex-1 py-2 text-sm font-medium rounded-md transition ${
                  billingCycle === 'annual' ? 'bg-purple text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                Annual (${selectedPlan.annualPrice}/yr)
              </button>
            </div>

            <div className="bg-dark border border-purple/20 rounded-xl p-6 mb-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xl font-bold">{selectedPlan.name} Plan</h2>
                <span className="text-xs bg-cyan/20 text-cyan px-2.5 py-1 rounded-full font-medium">
                  {billingCycle === 'annual' ? 'Save 2 months' : 'Flexible'}
                </span>
              </div>
              <div className="text-4xl font-bold mb-3">
                ${price}
                <span className="text-base text-gray-400 font-normal">/{billingCycle === 'annual' ? 'year' : 'month'}</span>
              </div>

              <ul className="space-y-2 mb-6 text-sm text-gray-300">
                {selectedPlan.features.map((f, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-cyan">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={handleDodoCheckout}
                disabled={loading}
                className="w-full bg-cyan hover:bg-cyan-dark text-dark font-semibold py-3 rounded-lg transition disabled:opacity-50"
              >
                {loading ? 'Redirecting to Dodo Payments...' : `Continue to Checkout ($${price})`}
              </button>

              <p className="text-center text-xs text-gray-500 mt-3">
                Supports Cards, Apple/Google Pay & UPI. Cancel anytime.
              </p>
            </div>

            <Link href="/pricing" className="text-center block text-cyan hover:text-cyan-dark text-sm">
              ← Back to Pricing
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-cyan border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  )
}

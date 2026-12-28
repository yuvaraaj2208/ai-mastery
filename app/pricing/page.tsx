'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { PRICING_PLANS, TIER_RANK, type BillingCycle, type UserTier } from '@/lib/access'

export default function PricingPage() {
  const [activeTab, setActiveTab] = useState<number | null>(null)
  const [currentTier, setCurrentTier] = useState<UserTier | null>(null)
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly')

  useEffect(() => {
    async function loadTier() {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) return
      const { data } = await supabase
        .from('users')
        .select('tier, subscription_status')
        .eq('id', session.user.id)
        .single()
      if (data?.tier) setCurrentTier(data.tier as UserTier)
    }
    loadTier()
  }, [])

  function getButtonState(tierSlug: Exclude<UserTier, 'trial'>) {
    if (!currentTier || currentTier === 'trial') return 'buy'
    if (currentTier === tierSlug) return 'current'
    if ((TIER_RANK[tierSlug] ?? 0) < (TIER_RANK[currentTier] ?? 0)) return 'downgrade'
    return 'upgrade'
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white">
      <div className="px-6 py-4 flex items-center justify-between border-b border-white/5 max-w-7xl mx-auto">
        <Link href="/" className="font-bold text-lg">
          <span className="text-cyan">AI</span> Mastery
        </Link>
        <div className="flex gap-4 text-sm">
          <Link href="/dashboard" className="text-gray-400 hover:text-white transition">Dashboard</Link>
          <Link href="/login" className="text-gray-400 hover:text-white transition">Login</Link>
        </div>
      </div>

      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold text-center mb-3">Simple, Transparent Pricing</h1>
        <p className="text-center text-gray-400 mb-8">Start with a 7-day free trial. Upgrade anytime via Dodo Payments (Global Cards & UPI).</p>

        {/* Billing Cycle Toggle */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex bg-darker border border-purple/30 rounded-xl p-1">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition ${
                billingCycle === 'monthly' ? 'bg-purple text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('annual')}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition flex items-center gap-2 ${
                billingCycle === 'annual' ? 'bg-purple text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              Annual
              <span className="text-xs bg-cyan/20 text-cyan px-2 py-0.5 rounded-full">2 months free</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {PRICING_PLANS.map((plan) => {
            const btnState = getButtonState(plan.tier)
            const price = billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice
            return (
              <div
                key={plan.tier}
                className={`rounded-xl p-8 transition ${
                  plan.highlighted
                    ? 'bg-gradient-to-b from-purple/30 to-purple/10 border-2 border-cyan md:scale-105 shadow-2xl'
                    : 'bg-darker border border-purple/20 hover:border-cyan/50'
                }`}
              >
                {plan.highlighted && <div className="text-cyan text-xs font-semibold mb-3">MOST POPULAR</div>}
                {btnState === 'current' && (
                  <div className="text-green-400 text-xs font-semibold mb-3">✓ YOUR CURRENT PLAN</div>
                )}
                <h3 className="text-2xl font-bold mb-1">{plan.name}</h3>
                <p className="text-gray-400 mb-6 text-sm">{plan.description}</p>
                <div className="mb-6">
                  <div className="text-5xl font-bold mb-1">
                    ${price}
                    <span className="text-lg text-gray-400">/{billingCycle === 'annual' ? 'year' : 'month'}</span>
                  </div>
                </div>

                {btnState === 'current' ? (
                  <div className="w-full py-3 rounded-lg font-semibold mb-8 text-center bg-green-900/40 text-green-400 border border-green-700">
                    Current Plan
                  </div>
                ) : btnState === 'downgrade' ? (
                  <div className="w-full py-3 rounded-lg font-semibold mb-8 text-center bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700">
                    Included in Your Plan
                  </div>
                ) : (
                  <Link
                    href={`/checkout?tier=${plan.tier}&cycle=${billingCycle}`}
                    className={`w-full py-3 rounded-lg font-semibold mb-8 transition block text-center ${
                      plan.highlighted
                        ? 'bg-cyan text-dark hover:bg-cyan-dark'
                        : 'bg-purple hover:bg-purple-dark'
                    }`}
                  >
                    {currentTier && currentTier !== 'trial' ? `Upgrade to ${plan.name}` : `Choose ${plan.name}`}
                  </Link>
                )}

                <div className="space-y-3">
                  {plan.features.map((feature, idx) => (
                    <div key={idx} className="flex gap-3 text-sm">
                      <span className="text-cyan">✓</span>
                      <span className="text-gray-300">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-12">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {[
            { q: 'Do I need prior AI knowledge?', a: 'No! Our tips, prompts, and interactive micro-courses are built for all skill levels.' },
            { q: 'How does the 7-day free trial work?', a: 'Sign up with no credit card required, explore the library and AI Prompt Playground, and upgrade when ready.' },
            { q: 'What payment methods are supported?', a: 'We use Dodo Payments, supporting global credit/debit cards, Apple Pay, Google Pay, and Indian UPI.' },
          ].map((faq, idx) => (
            <div key={idx} className="border border-purple/20 rounded-lg overflow-hidden">
              <button
                onClick={() => setActiveTab(activeTab === idx ? null : idx)}
                className="w-full p-5 text-left flex justify-between items-center hover:bg-darker/50 transition"
              >
                <span className="font-semibold">{faq.q}</span>
                <span className={`text-cyan transition transform ${activeTab === idx ? 'rotate-180' : ''}`}>▼</span>
              </button>
              {activeTab === idx && (
                <div className="px-5 pb-5 text-gray-400 border-t border-purple/20 text-sm">{faq.a}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-purple/20 py-10 px-4 text-center text-gray-500 text-sm">
        <p>&copy; {new Date().getFullYear()} AI Mastery. All rights reserved.</p>
      </footer>
    </div>
  )
}

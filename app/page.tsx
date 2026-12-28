'use client'

import { useState } from 'react'
import Link from 'next/link'
import { PRICING_PLANS } from '@/lib/access'

export default function LandingPage() {
  const [faqOpen, setFaqOpen] = useState<number | null>(null)
  const [demoOpen, setDemoOpen] = useState(false)

  return (
    <div className="min-h-screen bg-gradient-to-b from-dark via-darker to-dark text-white">
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-dark/80 border-b border-purple/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="text-2xl font-bold">
            <span className="text-cyan">AI</span> Mastery
          </div>
          <div className="flex items-center gap-6">
            <Link href="/pricing" className="text-sm text-gray-300 hover:text-cyan transition hidden sm:inline">
              Pricing
            </Link>
            <Link href="/login" className="hover:text-cyan transition text-sm">
              Login
            </Link>
            <Link href="/signup" className="bg-purple hover:bg-purple-dark px-5 py-2 rounded-lg transition text-sm font-semibold">
              Start 7-Day Trial
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <div className="inline-block bg-purple/20 border border-purple/40 text-purple-300 text-xs font-semibold px-4 py-1.5 rounded-full mb-6">
          1,000+ AI Tips, Prompts, Templates & Interactive Micro-Courses
        </div>
        <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
          Learn AI.
          <br />
          <span className="text-cyan">Build Leverage.</span>
          <br />
          Stay Ahead.
        </h1>
        <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
          Master practical AI workflows with our self-updating library, Interactive AI Prompt Playground, and zero-video micro-courses.
        </p>
        <div className="flex gap-4 justify-center flex-wrap">
          <Link href="/signup" className="bg-cyan hover:bg-cyan-dark text-dark px-8 py-3 rounded-lg font-semibold transition">
            Start 7-Day Free Trial
          </Link>
          <button
            onClick={() => setDemoOpen(true)}
            className="border-2 border-cyan text-cyan hover:bg-cyan/10 px-8 py-3 rounded-lg font-semibold transition"
          >
            Preview Platform
          </button>
        </div>
        <p className="text-gray-500 mt-6 text-sm">No credit card required • 7-day free trial • Cancel anytime</p>
      </section>

      {/* Interactive Preview Modal */}
      {demoOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-darker border border-cyan/30 rounded-2xl max-w-2xl w-full p-6 sm:p-8 text-left relative">
            <button
              onClick={() => setDemoOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white text-xl"
            >
              ✕
            </button>
            <h3 className="text-2xl font-bold mb-2">Inside AI Mastery</h3>
            <p className="text-gray-400 text-sm mb-6">Everything you get in one unified workspace:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="bg-dark border border-white/10 rounded-xl p-4">
                <div className="text-2xl mb-2">📚</div>
                <h4 className="font-semibold mb-1">1,000+ Curated Assets</h4>
                <p className="text-xs text-gray-400">Tips, copy-paste prompts, and downloadable templates updated every 3 days.</p>
              </div>
              <div className="bg-dark border border-white/10 rounded-xl p-4">
                <div className="text-2xl mb-2">⚡</div>
                <h4 className="font-semibold mb-1">AI Prompt Playground</h4>
                <p className="text-xs text-gray-400">Fill in prompt variables and run them live inside the app with instant output.</p>
              </div>
              <div className="bg-dark border border-white/10 rounded-xl p-4">
                <div className="text-2xl mb-2">🎓</div>
                <h4 className="font-semibold mb-1">Interactive Micro-Courses</h4>
                <p className="text-xs text-gray-400">5-minute text playbooks with checklists, quizzes, and live prompt exercises.</p>
              </div>
              <div className="bg-dark border border-white/10 rounded-xl p-4">
                <div className="text-2xl mb-2">📊</div>
                <h4 className="font-semibold mb-1">Learning Analytics & Vault</h4>
                <p className="text-xs text-gray-400">Bookmark favorites, track your daily streak, and measure progress.</p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDemoOpen(false)} className="px-4 py-2 text-sm text-gray-400 hover:text-white">
                Close
              </button>
              <Link href="/signup" className="bg-cyan text-dark font-semibold px-6 py-2 rounded-lg text-sm hover:bg-cyan-dark transition">
                Start 7-Day Free Trial →
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Pricing Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <h2 className="text-4xl font-bold text-center mb-4">Simple, Transparent Pricing</h2>
        <p className="text-center text-gray-400 mb-14">Start free for 7 days. Save 2 months with annual billing.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {PRICING_PLANS.map((plan) => (
            <div
              key={plan.tier}
              className={`rounded-xl p-8 transition ${
                plan.highlighted
                  ? 'bg-gradient-to-b from-purple/30 to-purple/10 border-2 border-cyan md:scale-105 shadow-2xl'
                  : 'bg-darker border border-purple/20 hover:border-cyan/50'
              }`}
            >
              {plan.highlighted && <div className="text-cyan text-xs font-semibold mb-3">MOST POPULAR</div>}
              <h3 className="text-2xl font-bold mb-2">{plan.name}</h3>
              <p className="text-gray-400 mb-6 text-sm">{plan.description}</p>
              <div className="mb-6">
                <div className="text-5xl font-bold mb-2">
                  ${plan.monthlyPrice}
                  <span className="text-lg text-gray-400">/month</span>
                </div>
              </div>
              <Link
                href="/signup"
                className={`w-full py-3 rounded-lg font-semibold mb-8 transition block text-center ${
                  plan.highlighted ? 'bg-cyan text-dark hover:bg-cyan-dark' : 'bg-purple hover:bg-purple-dark'
                }`}
              >
                Start 7-Day Free Trial
              </Link>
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

      {/* FAQ Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
        <h2 className="text-4xl font-bold text-center mb-12">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {[
            { q: 'Do I need prior AI knowledge?', a: 'No! Our tips, prompts, and interactive micro-courses are designed for beginners and pros alike.' },
            { q: 'How does the 7-day free trial work?', a: 'Create an account with no credit card required and get 7 days to explore the library and AI Playground.' },
            { q: 'Can I cancel anytime?', a: 'Yes. You can manage or cancel your subscription anytime with no hidden fees.' },
          ].map((faq, idx) => (
            <div key={idx} className="border border-purple/20 rounded-lg overflow-hidden">
              <button
                onClick={() => setFaqOpen(faqOpen === idx ? null : idx)}
                className="w-full p-6 text-left flex justify-between items-center hover:bg-darker/50 transition"
              >
                <span className="font-semibold">{faq.q}</span>
                <span className={`text-cyan transition transform ${faqOpen === idx ? 'rotate-180' : ''}`}>▼</span>
              </button>
              {faqOpen === idx && (
                <div className="px-6 pb-6 text-gray-400 border-t border-purple/20 text-sm">{faq.a}</div>
              )}
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-purple/20 py-10 px-4 sm:px-6 lg:px-8 text-center text-gray-500 text-sm">
        <p>&copy; {new Date().getFullYear()} AI Mastery. All rights reserved.</p>
      </footer>
    </div>
  )
}

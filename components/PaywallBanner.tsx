'use client'

import Link from 'next/link'

type PaywallBannerProps = {
  requiredTier?: string
  title?: string
  description?: string
  trialExpired?: boolean
}

export default function PaywallBanner({
  requiredTier = 'pro',
  title,
  description,
  trialExpired = false,
}: PaywallBannerProps) {
  const tierLabel = requiredTier.toUpperCase()

  return (
    <div className="bg-darker border border-purple/40 rounded-2xl p-8 text-center max-w-xl mx-auto my-12 shadow-2xl">
      <div className="w-12 h-12 rounded-full bg-purple/20 text-purple-300 flex items-center justify-center text-2xl mx-auto mb-4">
        🔒
      </div>
      <h2 className="text-2xl font-bold mb-2">
        {title || (trialExpired ? 'Your 7-Day Free Trial Has Ended' : `Unlock with ${tierLabel} Plan`)}
      </h2>
      <p className="text-gray-400 text-sm mb-6">
        {description ||
          (trialExpired
            ? 'Choose a plan to restore full access to your AI Tips, Prompts, Templates, and Playground.'
            : `This resource requires the ${tierLabel} tier. Upgrade now for instant access.`)}
      </p>
      <div className="flex gap-3 justify-center flex-wrap">
        <Link
          href={`/pricing`}
          className="bg-cyan hover:bg-cyan-dark text-dark font-semibold px-6 py-2.5 rounded-lg transition text-sm"
        >
          View Plans & Upgrade →
        </Link>
        <Link
          href="/library"
          className="bg-white/5 hover:bg-white/10 text-gray-300 px-5 py-2.5 rounded-lg transition text-sm"
        >
          Back to Library
        </Link>
      </div>
    </div>
  )
}

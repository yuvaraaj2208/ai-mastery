export type UserRole = 'user' | 'editor' | 'admin'
export type UserTier = 'trial' | 'basic' | 'pro' | 'vip'
export type BillingCycle = 'monthly' | 'annual'

export type UserProfile = {
  id: string
  email: string
  name: string | null
  role: UserRole
  tier: UserTier
  trial_until: string | null
  subscription_status: string | null
  dodo_customer_id?: string | null
  dodo_subscription_id?: string | null
  billing_cycle?: BillingCycle | null
  created_at?: string
}

export const TIER_RANK: Record<UserTier, number> = {
  trial: 0,
  basic: 1,
  pro: 2,
  vip: 3,
}

export const PLAYGROUND_DAILY_LIMITS: Record<UserTier, number> = {
  trial: 3,
  basic: 5,
  pro: 50,
  vip: 250,
}

export const PRICING_PLANS = [
  {
    tier: 'basic' as const,
    name: 'Basic',
    monthlyPrice: 19,
    annualPrice: 190,
    description: 'Essential AI tips, prompts, and templates',
    features: [
      'Full Tips, Prompts & Templates library',
      'Bookmarking & Saved Vault',
      'One-click copy & template downloads',
      '5 AI Playground runs/day',
      'Community access',
    ],
  },
  {
    tier: 'pro' as const,
    name: 'Pro',
    monthlyPrice: 49,
    annualPrice: 490,
    highlighted: true,
    description: 'Interactive AI tools & structured micro-courses',
    features: [
      'Everything in Basic +',
      '50 AI Playground runs/day',
      'All Interactive Micro-Courses',
      'Real-time Learning Analytics',
      'Early access to new content drops',
    ],
  },
  {
    tier: 'vip' as const,
    name: 'VIP',
    monthlyPrice: 149,
    annualPrice: 1490,
    description: 'Maximum AI power & priority support',
    features: [
      'Everything in Pro +',
      '250 AI Playground runs/day',
      'Custom Prompt & Template requests',
      'Weekly Live Office Hours',
      'Priority support & VIP community',
    ],
  },
]

export function isAdminOrEditor(role?: string | null): boolean {
  return role === 'admin' || role === 'editor'
}

export function isTrialExpired(user: Pick<UserProfile, 'tier' | 'trial_until' | 'subscription_status'> | null): boolean {
  if (!user) return false
  if (user.tier !== 'trial') return false
  if (user.subscription_status === 'active') return false
  if (!user.trial_until) return false
  return new Date(user.trial_until).getTime() < Date.now()
}

export function getTrialDaysLeft(trialUntil?: string | null): number {
  if (!trialUntil) return 0
  const diff = new Date(trialUntil).getTime() - Date.now()
  if (diff <= 0) return 0
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

export function hasTierAccess(
  user: Pick<UserProfile, 'role' | 'tier' | 'trial_until' | 'subscription_status'> | null,
  requiredTier: string | null | undefined
): boolean {
  if (!user) return false
  if (isAdminOrEditor(user.role)) return true
  const req = (requiredTier || 'basic').toLowerCase() as UserTier
  if (user.tier === 'trial') {
    if (isTrialExpired(user)) return false
    // During active 7-day trial, grant Basic access (and preview Pro/VIP)
    return TIER_RANK[req] <= TIER_RANK.basic
  }
  return (TIER_RANK[user.tier] ?? 0) >= (TIER_RANK[req] ?? 1)
}

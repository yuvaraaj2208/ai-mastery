import { NextRequest, NextResponse } from 'next/server'
import { createDodoCheckoutSession } from '@/lib/dodo'
import { getAuthUserFromRequest } from '@/lib/supabase-server'
import { TIER_RANK, type BillingCycle, type UserTier } from '@/lib/access'

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    const body = await request.json()
    const tier = (body.tier || 'pro') as Exclude<UserTier, 'trial'>
    const billingCycle = (body.billingCycle === 'annual' ? 'annual' : 'monthly') as BillingCycle

    if (!['basic', 'pro', 'vip'].includes(tier)) {
      return NextResponse.json({ error: 'Invalid plan tier' }, { status: 400 })
    }

    if (user.subscription_status === 'active' && TIER_RANK[user.tier as UserTier] >= TIER_RANK[tier]) {
      return NextResponse.json(
        { error: `You already have the ${user.tier.toUpperCase()} plan or higher.` },
        { status: 400 }
      )
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin
    const session = await createDodoCheckoutSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      tier,
      billingCycle,
      returnUrl: `${appUrl}/dashboard?upgraded=true`,
    })

    return NextResponse.json({
      success: true,
      sessionId: session.sessionId,
      checkoutUrl: session.checkoutUrl,
    })
  } catch (error: any) {
    console.error('Dodo checkout error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to start checkout' },
      { status: 500 }
    )
  }
}

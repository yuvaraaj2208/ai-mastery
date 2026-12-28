import crypto from 'crypto'
import type { BillingCycle, UserTier } from './access'

const DODO_BASE_URL =
  process.env.DODO_ENVIRONMENT === 'live_mode'
    ? 'https://live.dodopayments.com'
    : 'https://test.dodopayments.com'

export function getDodoProductId(tier: Exclude<UserTier, 'trial'>, cycle: BillingCycle): string | undefined {
  const map: Record<string, string | undefined> = {
    'basic:monthly': process.env.DODO_PRODUCT_BASIC_MONTHLY,
    'basic:annual': process.env.DODO_PRODUCT_BASIC_ANNUAL,
    'pro:monthly': process.env.DODO_PRODUCT_PRO_MONTHLY,
    'pro:annual': process.env.DODO_PRODUCT_PRO_ANNUAL,
    'vip:monthly': process.env.DODO_PRODUCT_VIP_MONTHLY,
    'vip:annual': process.env.DODO_PRODUCT_VIP_ANNUAL,
  }
  return map[`${tier}:${cycle}`]
}

export async function createDodoCheckoutSession(params: {
  userId: string
  email: string
  name?: string | null
  tier: Exclude<UserTier, 'trial'>
  billingCycle: BillingCycle
  returnUrl: string
}) {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY
  if (!apiKey) {
    throw new Error('DODO_PAYMENTS_API_KEY is not configured')
  }

  const productId = getDodoProductId(params.tier, params.billingCycle)
  if (!productId) {
    throw new Error(`Missing Dodo product ID for ${params.tier} (${params.billingCycle})`)
  }

  const response = await fetch(`${DODO_BASE_URL}/checkouts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      product_cart: [{ product_id: productId, quantity: 1 }],
      customer: {
        email: params.email,
        name: params.name || params.email.split('@')[0],
      },
      metadata: {
        user_id: params.userId,
        tier: params.tier,
        billing_cycle: params.billingCycle,
      },
      return_url: params.returnUrl,
    }),
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data?.message || data?.error || 'Dodo checkout creation failed')
  }

  return {
    sessionId: data.session_id as string,
    checkoutUrl: data.checkout_url as string,
  }
}

export function verifyDodoWebhookSignature(
  rawBody: string,
  headers: {
    id: string | null
    timestamp: string | null
    signature: string | null
  }
): boolean {
  const secret = process.env.DODO_WEBHOOK_SECRET
  if (!secret || !headers.id || !headers.timestamp || !headers.signature) {
    return false
  }

  // Standard Webhooks format: whsec_<base64>
  const cleanSecret = secret.startsWith('whsec_') ? secret.slice(6) : secret
  const key = Buffer.from(cleanSecret, 'base64')
  const signedPayload = `${headers.id}.${headers.timestamp}.${rawBody}`
  const expected = crypto.createHmac('sha256', key).update(signedPayload).digest('base64')

  const signatures = headers.signature.split(' ').map((s) => s.replace(/^v1,/, ''))
  return signatures.some((sig) => {
    try {
      return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
    } catch {
      return false
    }
  })
}

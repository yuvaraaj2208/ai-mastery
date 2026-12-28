import { NextRequest, NextResponse } from 'next/server'
import { verifyDodoWebhookSignature } from '@/lib/dodo'
import { getSupabaseAdmin } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text()

    if (process.env.DODO_WEBHOOK_SECRET) {
      const valid = verifyDodoWebhookSignature(rawBody, {
        id: request.headers.get('webhook-id'),
        timestamp: request.headers.get('webhook-timestamp'),
        signature: request.headers.get('webhook-signature'),
      })
      if (!valid) {
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 })
      }
    }

    const event = JSON.parse(rawBody)
    const eventType: string = event.type || ''
    const data = event.data || {}
    const metadata = data.metadata || {}
    const userId: string | undefined = metadata.user_id
    const tier: string | undefined = metadata.tier
    const billingCycle: string = metadata.billing_cycle || 'monthly'

    const supabase = getSupabaseAdmin()

    if (
      eventType === 'subscription.active' ||
      eventType === 'subscription.renewed' ||
      eventType === 'payment.succeeded'
    ) {
      if (userId && tier) {
        await supabase
          .from('users')
          .update({
            tier,
            subscription_status: 'active',
            trial_until: null,
            billing_cycle: billingCycle,
            dodo_customer_id: data.customer?.customer_id || data.customer_id || null,
            dodo_subscription_id: data.subscription_id || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)

        const amount = typeof data.total_amount === 'number' ? data.total_amount / 100 : 0
        await supabase.from('payments').insert([
          {
            user_id: userId,
            email: data.customer?.email || null,
            name: data.customer?.name || null,
            amount_paid: amount,
            currency: data.currency || 'USD',
            dodo_payment_id: data.payment_id || null,
            dodo_subscription_id: data.subscription_id || null,
            tier,
            billing_cycle: billingCycle,
            status: 'completed',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ])
      }
    } else if (eventType === 'subscription.cancelled' || eventType === 'subscription.expired') {
      if (userId) {
        await supabase
          .from('users')
          .update({
            subscription_status: 'canceled',
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)
      }
    } else if (eventType === 'subscription.on_hold' || eventType === 'payment.failed') {
      if (userId) {
        await supabase
          .from('users')
          .update({
            subscription_status: 'past_due',
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)
      }
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Dodo webhook error:', error)
    return NextResponse.json({ error: 'Webhook handler failed' }, { status: 500 })
  }
}

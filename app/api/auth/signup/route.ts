import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  try {
    const { email, password, name } = await request.json()

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'Missing required fields (email, password, name)' },
        { status: 400 }
      )
    }

    const supabase = getSupabaseAdmin()

    // Create user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    })

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: authError?.message || 'Failed to create user' },
        { status: 400 }
      )
    }

    // 7-day free trial
    const trialUntil = new Date()
    trialUntil.setDate(trialUntil.getDate() + 7)

    const { error: profileError } = await supabase
      .from('users')
      .insert([
        {
          id: authData.user.id,
          name,
          email,
          role: 'user',
          tier: 'trial',
          trial_until: trialUntil.toISOString(),
          subscription_status: 'trialing',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ])

    if (profileError) {
      await supabase.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json(
        { error: 'Failed to create user profile: ' + profileError.message },
        { status: 400 }
      )
    }

    // Optional Mailgun welcome email
    if (process.env.MAILGUN_API_KEY && process.env.MAILGUN_DOMAIN) {
      try {
        await fetch(`https://api.mailgun.net/v3/${process.env.MAILGUN_DOMAIN}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${Buffer.from(`api:${process.env.MAILGUN_API_KEY}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            from: process.env.MAILGUN_FROM_EMAIL || 'noreply@aimastery.com',
            to: email,
            subject: 'Welcome to AI Mastery! Your 7-Day Free Trial Starts Now',
            text: `Hi ${name},\n\nYour 7-day free trial has started! Explore AI Tips, Prompts, Templates, and the AI Prompt Playground.\n\nTrial ends: ${trialUntil.toLocaleDateString()}\n\nVisit your dashboard: ${process.env.NEXT_PUBLIC_APP_URL || ''}/dashboard\n\nEnjoy!`,
          }).toString(),
        })
      } catch (emailError) {
        console.error('Email send failed (non-critical):', emailError)
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Trial started! You have 7 days of free access.',
        user: {
          id: authData.user.id,
          email,
          name,
          role: 'user',
          tier: 'trial',
          trial_until: trialUntil.toISOString(),
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Signup error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

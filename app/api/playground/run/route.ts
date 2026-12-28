import { NextRequest, NextResponse } from 'next/server'
import { generateAIResponse } from '@/lib/ai'
import { getAuthUserFromRequest, getSupabaseAdmin } from '@/lib/supabase-server'
import { isAdminOrEditor, isTrialExpired, PLAYGROUND_DAILY_LIMITS, type UserTier } from '@/lib/access'

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please log in.' }, { status: 401 })
    }

    if (isTrialExpired(user)) {
      return NextResponse.json(
        { error: 'Your 7-day free trial has expired. Please upgrade to continue using the Playground.' },
        { status: 403 }
      )
    }

    const { prompt, promptId, promptTitle } = await request.json()
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Prompt text is required.' }, { status: 400 })
    }

    const supabase = getSupabaseAdmin()
    const dailyLimit = isAdminOrEditor(user.role)
      ? 1000
      : PLAYGROUND_DAILY_LIMITS[(user.tier as UserTier) || 'trial'] ?? 3

    // Count today's runs
    const startOfDay = new Date()
    startOfDay.setUTCHours(0, 0, 0, 0)
    const { count } = await supabase
      .from('prompt_runs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .gte('created_at', startOfDay.toISOString())

    const usedToday = count ?? 0
    if (usedToday >= dailyLimit) {
      return NextResponse.json(
        { error: `Daily limit of ${dailyLimit} Playground runs reached for your ${user.tier.toUpperCase()} plan. Upgrade for higher limits.` },
        { status: 429 }
      )
    }

    const { text, provider } = await generateAIResponse({ prompt: prompt.trim() })

    await supabase.from('prompt_runs').insert([
      {
        user_id: user.id,
        prompt_id: promptId || null,
        prompt_title: promptTitle || 'Custom Playground Prompt',
        rendered_prompt: prompt.trim(),
        output_text: text,
        provider,
        created_at: new Date().toISOString(),
      },
    ])

    await supabase.from('content_views').insert([
      {
        user_id: user.id,
        content_type: 'prompt',
        content_id: promptId || 'playground',
        action: 'playground_run',
        viewed_at: new Date().toISOString(),
      },
    ])

    return NextResponse.json({
      success: true,
      output: text,
      provider,
      remainingToday: Math.max(0, dailyLimit - usedToday - 1),
      dailyLimit,
    })
  } catch (error: any) {
    console.error('Playground run error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to run prompt' },
      { status: 500 }
    )
  }
}

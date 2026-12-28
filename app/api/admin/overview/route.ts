import { NextRequest, NextResponse } from 'next/server'
import { getAuthUserFromRequest, getSupabaseAdmin } from '@/lib/supabase-server'
import { isAdminOrEditor } from '@/lib/access'

export async function GET(request: NextRequest) {
  const actor = await getAuthUserFromRequest(request)
  if (!actor || !isAdminOrEditor(actor.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const supabase = getSupabaseAdmin()
  const [
    { count: totalUsers },
    { count: activePaid },
    { count: totalContent },
    { data: users },
    { data: payments },
    { data: agentLogs },
  ] = await Promise.all([
    supabase.from('users').select('*', { count: 'exact', head: true }),
    supabase.from('users').select('*', { count: 'exact', head: true }).eq('subscription_status', 'active'),
    supabase.from('content_items').select('*', { count: 'exact', head: true }).eq('content_status', 'published'),
    supabase
      .from('users')
      .select('id, email, name, role, tier, subscription_status, created_at')
      .order('created_at', { ascending: false })
      .limit(25),
    supabase
      .from('payments')
      .select('id, email, tier, amount_paid, currency, status, created_at')
      .order('created_at', { ascending: false })
      .limit(15),
    supabase
      .from('agent_tasks')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10),
  ])

  return NextResponse.json({
    metrics: {
      totalUsers: totalUsers ?? 0,
      activePaid: activePaid ?? 0,
      totalContent: totalContent ?? 0,
    },
    users: users ?? [],
    payments: payments ?? [],
    agentLogs: agentLogs ?? [],
  })
}

export async function POST(request: NextRequest) {
  const actor = await getAuthUserFromRequest(request)
  if (!actor || !isAdminOrEditor(actor.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { content_type, title, description, difficulty, tier_required, body_text } = body
  if (!content_type || !title || !body_text) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const supabase = getSupabaseAdmin()
  const { data: item, error: itemErr } = await supabase
    .from('content_items')
    .insert([
      {
        content_type,
        title,
        description: description || '',
        difficulty: difficulty || 'beginner',
        tier_required: tier_required || 'basic',
        tags: [content_type],
        content_status: 'published',
      },
    ])
    .select('id')
    .single()

  if (itemErr || !item) {
    return NextResponse.json({ error: itemErr?.message || 'Failed to create item' }, { status: 500 })
  }

  if (content_type === 'tip') {
    await supabase.from('tips_content').insert([{ content_id: item.id, full_text: body_text, hook: description || title }])
  } else if (content_type === 'prompt') {
    await supabase.from('prompts_content').insert([{ content_id: item.id, prompt_text: body_text, use_case: description || title }])
  } else if (content_type === 'template') {
    await supabase.from('templates_content').insert([{ content_id: item.id, template_type: 'Custom Template', included_elements: [body_text] }])
  }

  return NextResponse.json({ success: true, id: item.id }, { status: 201 })
}

export async function PATCH(request: NextRequest) {
  const actor = await getAuthUserFromRequest(request)
  if (!actor || actor.role !== 'admin') {
    return NextResponse.json({ error: 'Admin role required' }, { status: 403 })
  }

  const { userId, role, tier } = await request.json()
  if (!userId) {
    return NextResponse.json({ error: 'userId is required' }, { status: 400 })
  }

  const updates: Record<string, string> = { updated_at: new Date().toISOString() }
  if (role) updates.role = role
  if (tier) updates.tier = tier

  const supabase = getSupabaseAdmin()
  const { error } = await supabase.from('users').update(updates).eq('id', userId)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ success: true })
}

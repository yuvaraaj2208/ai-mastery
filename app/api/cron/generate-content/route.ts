import { NextRequest, NextResponse } from 'next/server'
import { runSelfLearningContentDrop } from '@/lib/content-engine'
import { getAuthUserFromRequest } from '@/lib/supabase-server'
import { isAdminOrEditor } from '@/lib/access'

async function handleCron(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization')
    const cronSecret = process.env.CRON_SECRET
    const isCronAuthorized = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`)

    if (!isCronAuthorized) {
      const user = await getAuthUserFromRequest(request)
      if (!user || !isAdminOrEditor(user.role)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }

    const result = await runSelfLearningContentDrop()
    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    console.error('Content engine error:', error)
    return NextResponse.json(
      { error: error?.message || 'Content generation failed' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  return handleCron(request)
}

export async function POST(request: NextRequest) {
  return handleCron(request)
}

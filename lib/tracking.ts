import { supabase } from '@/lib/supabase'

export type TrackAction = 'view' | 'copy' | 'download' | 'playground_run'

export async function trackContentAction(
  userId: string | undefined,
  contentType: string,
  contentId: string,
  action: TrackAction = 'view'
) {
  if (!userId) return
  try {
    await supabase.from('content_views').insert([
      {
        user_id: userId,
        content_type: contentType,
        content_id: contentId,
        action,
        viewed_at: new Date().toISOString(),
      },
    ])
  } catch {
    // Non-critical analytics tracking
  }
}

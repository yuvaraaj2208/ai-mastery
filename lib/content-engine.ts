import { generateAIResponse } from './ai'
import { getSupabaseAdmin } from './supabase-server'

export async function runSelfLearningContentDrop() {
  const supabase = getSupabaseAdmin()

  // 1. Self-learning signal: inspect recent content_views & top-performing items
  const [{ data: topItems }, { data: recentTitles }] = await Promise.all([
    supabase
      .from('content_items')
      .select('title, content_type, tags, difficulty, view_count, rating')
      .eq('content_status', 'published')
      .order('view_count', { ascending: false })
      .limit(15),
    supabase
      .from('content_items')
      .select('title')
      .order('created_at', { ascending: false })
      .limit(40),
  ])

  const tagFreq: Record<string, number> = {}
  for (const item of topItems || []) {
    for (const tag of item.tags || []) {
      tagFreq[tag] = (tagFreq[tag] || 0) + 1
    }
  }
  const topTags = Object.entries(tagFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([t]) => t)

  const existingTitleSet = new Set((recentTitles || []).map((r: any) => (r.title || '').toLowerCase().trim()))

  const prompt = `You are the AI Mastery Self-Learning Content Engine.
Top performing user topics right now: ${topTags.length ? topTags.join(', ') : 'AI productivity, automation, copywriting, coding, business workflows'}.
Avoid duplicating these recent titles: ${(recentTitles || []).slice(0, 15).map((r: any) => r.title).join(' | ')}.

Generate 1 practical AI Tip, 1 actionable AI Prompt (with [Variable] placeholders), and 1 reusable AI Template.
Return STRICT JSON matching this exact structure:
{
  "tip": {
    "title": "string",
    "description": "string (1-2 sentences)",
    "difficulty": "beginner" | "intermediate" | "advanced",
    "tier_required": "basic" | "pro",
    "tags": ["tag1", "tag2"],
    "reading_time": "4 min read",
    "hook": "string",
    "key_insight": "string",
    "full_text": "string (detailed actionable guide)",
    "step_1": "string",
    "step_2": "string",
    "step_3": "string",
    "example_text": "string",
    "tools_mentioned": ["ChatGPT", "Claude"]
  },
  "prompt": {
    "title": "string",
    "description": "string",
    "difficulty": "beginner" | "intermediate" | "advanced",
    "tier_required": "basic" | "pro",
    "tags": ["tag1", "tag2"],
    "use_case": "string",
    "prompt_text": "string with [Variable] placeholders",
    "example_input": "string",
    "example_output": "string",
    "variation_1": "string",
    "variation_2": "string",
    "tools_compatible": ["ChatGPT", "Claude", "Gemini"]
  },
  "template": {
    "title": "string",
    "description": "string",
    "difficulty": "beginner" | "intermediate" | "advanced",
    "tier_required": "pro" | "vip",
    "tags": ["tag1", "tag2"],
    "template_type": "Workflow Playbook",
    "time_saved": "3 hours/week",
    "difficulty_to_use": "Easy",
    "customization_level": "High",
    "included_elements": ["element 1", "element 2", "element 3"],
    "use_cases": ["use case 1", "use case 2"]
  }
}`

  const { text, provider } = await generateAIResponse({
    prompt,
    systemPrompt: 'You output valid JSON only, no markdown fences.',
    temperature: 0.8,
    jsonMode: true,
  })

  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim()
  const generated = JSON.parse(cleaned)
  const inserted: Array<{ id: string; type: string; title: string }> = []

  // Insert Tip
  if (generated.tip && !existingTitleSet.has(generated.tip.title.toLowerCase().trim())) {
    const { data: tipItem } = await supabase
      .from('content_items')
      .insert([
        {
          content_type: 'tip',
          title: generated.tip.title,
          description: generated.tip.description,
          difficulty: generated.tip.difficulty || 'beginner',
          tier_required: generated.tip.tier_required || 'basic',
          tags: generated.tip.tags || ['ai', 'productivity'],
          content_status: 'published',
        },
      ])
      .select('id, title')
      .single()

    if (tipItem) {
      await supabase.from('tips_content').insert([
        {
          content_id: tipItem.id,
          reading_time: generated.tip.reading_time || '4 min read',
          hook: generated.tip.hook,
          key_insight: generated.tip.key_insight,
          full_text: generated.tip.full_text,
          step_1: generated.tip.step_1,
          step_2: generated.tip.step_2,
          step_3: generated.tip.step_3,
          example_text: generated.tip.example_text,
          tools_mentioned: generated.tip.tools_mentioned || [],
        },
      ])
      inserted.push({ id: tipItem.id, type: 'tip', title: tipItem.title })
    }
  }

  // Insert Prompt
  if (generated.prompt && !existingTitleSet.has(generated.prompt.title.toLowerCase().trim())) {
    const { data: promptItem } = await supabase
      .from('content_items')
      .insert([
        {
          content_type: 'prompt',
          title: generated.prompt.title,
          description: generated.prompt.description,
          difficulty: generated.prompt.difficulty || 'intermediate',
          tier_required: generated.prompt.tier_required || 'basic',
          tags: generated.prompt.tags || ['prompt', 'workflow'],
          content_status: 'published',
        },
      ])
      .select('id, title')
      .single()

    if (promptItem) {
      await supabase.from('prompts_content').insert([
        {
          content_id: promptItem.id,
          use_case: generated.prompt.use_case,
          prompt_text: generated.prompt.prompt_text,
          example_input: generated.prompt.example_input,
          example_output: generated.prompt.example_output,
          variation_1: generated.prompt.variation_1,
          variation_2: generated.prompt.variation_2,
          tools_compatible: generated.prompt.tools_compatible || ['ChatGPT', 'Claude', 'Gemini'],
        },
      ])
      inserted.push({ id: promptItem.id, type: 'prompt', title: promptItem.title })
    }
  }

  // Insert Template
  if (generated.template && !existingTitleSet.has(generated.template.title.toLowerCase().trim())) {
    const { data: tplItem } = await supabase
      .from('content_items')
      .insert([
        {
          content_type: 'template',
          title: generated.template.title,
          description: generated.template.description,
          difficulty: generated.template.difficulty || 'intermediate',
          tier_required: generated.template.tier_required || 'pro',
          tags: generated.template.tags || ['template', 'automation'],
          content_status: 'published',
        },
      ])
      .select('id, title')
      .single()

    if (tplItem) {
      await supabase.from('templates_content').insert([
        {
          content_id: tplItem.id,
          template_type: generated.template.template_type || 'Workflow Playbook',
          time_saved: generated.template.time_saved || '3 hours/week',
          difficulty_to_use: generated.template.difficulty_to_use || 'Easy',
          customization_level: generated.template.customization_level || 'High',
          included_elements: generated.template.included_elements || [],
          use_cases: generated.template.use_cases || [],
        },
      ])
      inserted.push({ id: tplItem.id, type: 'template', title: tplItem.title })
    }
  }

  await supabase.from('agent_tasks').insert([
    {
      agent_name: 'SelfLearningContentEngine',
      task_type: 'auto_content_drop',
      task_data: { topTags, provider },
      status: 'completed',
      result: { insertedCount: inserted.length, inserted },
      executed_at: new Date().toISOString(),
    },
  ])

  return { provider, topTags, inserted }
}

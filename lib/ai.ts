export type AIProvider = 'gemini' | 'groq' | 'deepseek'

function resolveProvider(): AIProvider {
  const configured = (process.env.AI_PROVIDER || '').toLowerCase() as AIProvider
  if (configured === 'gemini' && process.env.GEMINI_API_KEY) return 'gemini'
  if (configured === 'groq' && process.env.GROQ_API_KEY) return 'groq'
  if (configured === 'deepseek' && process.env.DEEPSEEK_API_KEY) return 'deepseek'

  if (process.env.GEMINI_API_KEY) return 'gemini'
  if (process.env.GROQ_API_KEY) return 'groq'
  if (process.env.DEEPSEEK_API_KEY) return 'deepseek'

  throw new Error('No AI API key configured (set GEMINI_API_KEY, GROQ_API_KEY, or DEEPSEEK_API_KEY)')
}

export async function generateAIResponse(params: {
  prompt: string
  systemPrompt?: string
  temperature?: number
  jsonMode?: boolean
}): Promise<{ text: string; provider: AIProvider }> {
  const provider = resolveProvider()
  const system = params.systemPrompt || 'You are an expert AI assistant helping users execute practical workflows.'
  const temperature = params.temperature ?? 0.7

  if (provider === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY!
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: params.prompt }] }],
        generationConfig: {
          temperature,
          ...(params.jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      throw new Error(data?.error?.message || 'Gemini API request failed')
    }
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
    return { text, provider: 'gemini' }
  }

  const endpoint =
    provider === 'groq'
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://api.deepseek.com/v1/chat/completions'
  const apiKey = provider === 'groq' ? process.env.GROQ_API_KEY! : process.env.DEEPSEEK_API_KEY!
  const model = provider === 'groq' ? 'llama-3.3-70b-versatile' : 'deepseek-chat'

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: params.prompt },
      ],
      ...(params.jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data?.error?.message || `${provider} API request failed`)
  }
  const text = data?.choices?.[0]?.message?.content || ''
  return { text, provider }
}

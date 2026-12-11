import { jsonResponse } from '../_shared/jsonResponse.ts'
import { rateLimit } from '../_shared/guard.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

const TITAN_QUOTE_URL = 'https://portal.api.titan.exchange/api/v1/quote/swap'
const FETCH_TIMEOUT = 12_000

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = FETCH_TIMEOUT): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  const guard = rateLimit(req, corsHeaders, { name: 'titan', limit: 200 })
  if (guard) return guard

  try {
    const apiKey = Deno.env.get('TITAN_API_KEY')
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'TITAN_API_KEY not configured', fallback: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    const body = await req.json().catch(() => ({}))
    const params = (body?.params || {}) as Record<string, unknown>
    const required = ['inputMint', 'outputMint', 'amount', 'userPublicKey'] as const
    for (const key of required) {
      if (!params[key]) {
        return new Response(
          JSON.stringify({ error: `Missing ${key}`, fallback: true }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
    }

    const searchParams = new URLSearchParams()
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue
      searchParams.set(key, String(value))
    }
    if (!searchParams.has('numQuotes')) searchParams.set('numQuotes', '5')
    if (!searchParams.has('includeAltContents')) searchParams.set('includeAltContents', 'true')
    if (!searchParams.has('slippageBps')) searchParams.set('slippageBps', '50')

    const url = `${TITAN_QUOTE_URL}?${searchParams.toString()}`
    console.log(`[titan-proxy] Quote ${params.inputMint} → ${params.outputMint} amount=${params.amount}`)

    const response = await fetchWithTimeout(url, {
      headers: {
        'x-api-key': apiKey,
        Accept: 'application/json',
      },
    })

    const text = await response.text()
    let data: unknown = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {
      return new Response(
        JSON.stringify({
          error: 'Titan returned non-JSON response',
          raw: text.slice(0, 400),
          titanStatus: response.status,
          fallback: true,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    if (!response.ok) {
      console.error(`[titan-proxy] Titan API error (${response.status}):`, text.slice(0, 400))
      return new Response(
        JSON.stringify({
          error: (data as { error?: unknown })?.error || text.slice(0, 200) || 'Titan quote failed',
          titanStatus: response.status,
          fallback: true,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      )
    }

    return await jsonResponse(req, data, { headers: corsHeaders })
  } catch (error: any) {
    const isTimeout = error?.name === 'AbortError'
    console.error('[titan-proxy] Error:', error?.message || error)
    return new Response(
      JSON.stringify({
        error: isTimeout ? 'Titan API request timed out' : (error?.message || 'Titan proxy error'),
        fallback: true,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})

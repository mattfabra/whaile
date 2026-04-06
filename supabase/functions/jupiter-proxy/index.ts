const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Current Jupiter API endpoints (api.jup.ag is reachable from Supabase edge runtime)
const JUPITER_API_BASE = 'https://api.jup.ag'
const JUPITER_QUOTE_URL = `${JUPITER_API_BASE}/swap/v1/quote`
const JUPITER_SWAP_URL = `${JUPITER_API_BASE}/swap/v1/swap`
const JUPITER_TOKENS_URL = `${JUPITER_API_BASE}/tokens/v1`

// Fallback host if primary fails
const FALLBACK_API_BASE = 'https://lite-api.jup.ag'

const FETCH_TIMEOUT = 15_000 // 15 seconds

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = FETCH_TIMEOUT): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { ...options, signal: controller.signal })
    return response
  } finally {
    clearTimeout(timer)
  }
}

async function fetchWithFallback(primaryUrl: string, fallbackUrl: string, options: RequestInit = {}): Promise<Response> {
  try {
    const response = await fetchWithTimeout(primaryUrl, options)
    return response
  } catch (err: any) {
    console.warn(`[jupiter-proxy] Primary failed (${primaryUrl}): ${err.message}. Trying fallback...`)
    return await fetchWithTimeout(fallbackUrl, options)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { endpoint, params } = await req.json()

    if (!endpoint) {
      return new Response(
        JSON.stringify({ error: 'Missing endpoint parameter' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    let response: Response

    switch (endpoint) {
      case 'quote': {
        const searchParams = new URLSearchParams()
        for (const [key, value] of Object.entries(params || {})) {
          searchParams.set(key, String(value))
        }
        const primaryUrl = `${JUPITER_QUOTE_URL}?${searchParams.toString()}`
        const fallbackUrl = `${FALLBACK_API_BASE}/swap/v1/quote?${searchParams.toString()}`
        console.log(`[jupiter-proxy] Quote request: ${primaryUrl}`)
        response = await fetchWithFallback(primaryUrl, fallbackUrl)
        break
      }

      case 'swap': {
        const primaryUrl = JUPITER_SWAP_URL
        const fallbackUrl = `${FALLBACK_API_BASE}/swap/v1/swap`
        console.log(`[jupiter-proxy] Swap request`)
        const fetchOptions: RequestInit = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        }
        response = await fetchWithFallback(primaryUrl, fallbackUrl, fetchOptions)
        break
      }

      case 'tokens': {
        const primaryUrl = JUPITER_TOKENS_URL
        const fallbackUrl = `${FALLBACK_API_BASE}/tokens/v1`
        console.log(`[jupiter-proxy] Token list request`)
        response = await fetchWithFallback(primaryUrl, fallbackUrl)
        break
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown endpoint: ${endpoint}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
    }

    const data = await response.json()

    if (!response.ok) {
      console.error(`[jupiter-proxy] Jupiter API error (${response.status}):`, JSON.stringify(data))
      return new Response(
        JSON.stringify({
          error: data?.error || data?.message || data,
          jupiterStatus: response.status,
          endpoint,
          upstreamUrl: response.url,
        }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error: any) {
    const isDns = error.message?.includes('dns') || error.message?.includes('NotFound') || error.message?.includes('not resolve')
    const isTimeout = error.name === 'AbortError'
    const userMessage = isDns
      ? 'Jupiter API temporarily unreachable (DNS). Try again shortly.'
      : isTimeout
        ? 'Jupiter API request timed out. Try again.'
        : error.message

    console.error(`[jupiter-proxy] Error:`, error.message)
    return new Response(
      JSON.stringify({ error: userMessage, raw: error.message }),
      { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

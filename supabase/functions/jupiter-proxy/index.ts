import { jsonResponse } from '../_shared/jsonResponse.ts'
import { rateLimit } from "../_shared/guard.ts";
import { quoteWithFallback } from './quoteFallback.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// Current Jupiter API endpoints
const JUPITER_API_BASE = 'https://api.jup.ag'
const JUPITER_QUOTE_URL = `${JUPITER_API_BASE}/swap/v1/quote`
const JUPITER_SWAP_URL = `${JUPITER_API_BASE}/swap/v1/swap`
const JUPITER_TOKENS_URL = `${JUPITER_API_BASE}/tokens/v2/search`

// Fallback host
const FALLBACK_API_BASE = 'https://lite-api.jup.ag'

const FETCH_TIMEOUT = 15_000

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = FETCH_TIMEOUT): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, { ...options, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function fetchWithFallback(primaryUrl: string, fallbackUrl: string, options: RequestInit = {}, quoteRead = false): Promise<Response> {
  // api.jup.ag requires a dedicated Jupiter key, not the Lovable gateway key.
  // Without one, use the public host directly rather than hitting its gateway.
  const apiKey = Deno.env.get('JUPITER_API_KEY');
  if (!apiKey) return fetchWithTimeout(fallbackUrl, options);
  if (quoteRead) {
    const headers = new Headers(options.headers);
    headers.set('x-api-key', apiKey);
    return quoteWithFallback(
      () => fetchWithTimeout(primaryUrl, { ...options, headers }, 4000),
      () => fetchWithTimeout(fallbackUrl, options, 4000),
    );
  }
  try {
    const headers = new Headers(options.headers);
    headers.set('x-api-key', apiKey);
    const response = await fetchWithTimeout(primaryUrl, { ...options, headers })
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

  const guard = rateLimit(req, corsHeaders, { name: "jupiter", limit: 300 });
  if (guard) return guard;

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
      case 'price': {
        // Derive price from a quote: swap 1 SOL worth of input to get the rate
        const ids = params?.ids || ''
        const vsToken = params?.vsToken || 'So11111111111111111111111111111111111111112'
        // Quote 1 SOL (1e9 lamports) of vsToken -> ids token to get the rate
        const oneUnit = '1000000000'
        const searchParams = new URLSearchParams()
        searchParams.set('inputMint', vsToken)
        searchParams.set('outputMint', ids)
        searchParams.set('amount', oneUnit)
        searchParams.set('slippageBps', '50')
        const primaryUrl = `${JUPITER_QUOTE_URL}?${searchParams.toString()}`
        const fallbackUrl = `${FALLBACK_API_BASE}/swap/v1/quote?${searchParams.toString()}`
        console.log(`[jupiter-proxy] Price-via-quote request: ${primaryUrl}`)
        const quoteResponse = await fetchWithFallback(primaryUrl, fallbackUrl, {}, true)
        if (!quoteResponse.ok) { response = quoteResponse; break; }
        const quoteData = await quoteResponse.json()
        
        // Calculate price: how many units of output per 1 unit of input
        const inAmount = Number(quoteData?.inAmount || oneUnit)
        const outAmount = Number(quoteData?.outAmount || 0)
        // Price = inAmount/outAmount (how much of input token per 1 output token)
        const price = outAmount > 0 ? inAmount / outAmount : 0
        
        // Return in Jupiter price API format
        const priceData = {
          data: {
            [ids]: {
              id: ids,
              mintSymbol: '',
              vsToken: vsToken,
              vsTokenSymbol: 'SOL',
              price: price,
            }
          }
        }
        return new Response(JSON.stringify(priceData), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        })
      }

      case 'quote': {
        const searchParams = new URLSearchParams()
        for (const [key, value] of Object.entries(params || {})) {
          searchParams.set(key, String(value))
        }
        const primaryUrl = `${JUPITER_QUOTE_URL}?${searchParams.toString()}`
        const fallbackUrl = `${FALLBACK_API_BASE}/swap/v1/quote?${searchParams.toString()}`
        console.log(`[jupiter-proxy] Quote request: ${primaryUrl}`)
        response = await fetchWithFallback(primaryUrl, fallbackUrl, {}, true)

        // Jupiter sometimes routes through a stale pool and answers 500
        // ("Pool has not been updated in a while"). Retry briefly before failing.
        for (let attempt = 0; attempt < 2 && response.status >= 500; attempt++) {
          const clone = response.clone()
          const body = await clone.text().catch(() => '')
          if (!body.includes('Pool has not been updated')) break
          console.warn(`[jupiter-proxy] Stale pool on quote, retry ${attempt + 1}`)
          await new Promise((r) => setTimeout(r, 400))
          response = await fetchWithFallback(primaryUrl, fallbackUrl, {}, true)
        }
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
        const searchParams = new URLSearchParams()
        if (params?.query) {
          searchParams.set('query', params.query)
        }
        if (!params?.query) {
          searchParams.set('query', 'SOL')
        }
        const primaryUrl = `${JUPITER_TOKENS_URL}?${searchParams.toString()}`
        const fallbackUrl = `${FALLBACK_API_BASE}/tokens/v2/search?${searchParams.toString()}`
        console.log(`[jupiter-proxy] Token search request: ${primaryUrl}`)
        response = await fetchWithFallback(primaryUrl, fallbackUrl)
        break
      }

      default:
        return new Response(
          JSON.stringify({ error: `Unknown endpoint: ${endpoint}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
    }

    // Throttling is unavailable data, never a usable quote or SDK exception.
    // Handle before JSON parsing since gateways can answer plain text/HTML.
    if (response.status === 429) {
      const retryHeader = response.headers.get('Retry-After');
      const retrySeconds = Number(retryHeader);
      const retryDate = retryHeader ? Date.parse(retryHeader) : NaN;
      const retryAfterSeconds = Number.isFinite(retrySeconds) && retrySeconds > 0
        ? Math.ceil(retrySeconds)
        : Number.isFinite(retryDate) ? Math.max(1, Math.ceil((retryDate - Date.now()) / 1000)) : 30;
      return new Response(JSON.stringify({
        error: 'A Jupiter está recebendo muitas consultas. Aguarde alguns instantes e tente novamente.',
        jupiterStatus: 429, endpoint, rateLimited: true, fallback: true, retryAfterSeconds,
      }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    // Handle non-JSON responses gracefully
    const contentType = response.headers.get('content-type') || ''
    if (!contentType.includes('application/json')) {
      const text = await response.text()
      console.error(`[jupiter-proxy] Non-JSON response (${response.status}): ${text.substring(0, 200)}`)
      return new Response(
        JSON.stringify({ error: 'Jupiter returned non-JSON response', raw: text.substring(0, 500) }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const data = await response.json()

    if (!response.ok) {
      console.error(`[jupiter-proxy] Jupiter API error (${response.status}):`, JSON.stringify(data))
      // Soft-fail for expected client-side conditions (e.g. token not tradable on Jupiter yet).
      // Returning 200 with a fallback flag prevents noisy runtime error reports on the client.
      const isNotTradable =
        data?.errorCode === 'TOKEN_NOT_TRADABLE' ||
        (typeof data?.error === 'string' && data.error.includes('not tradable'))
      const isStalePool =
        typeof data?.error === 'string' && data.error.includes('Pool has not been updated')
      if (isNotTradable || isStalePool || response.status === 400) {
        return new Response(
          JSON.stringify({
            error: data?.error || data?.message || 'Jupiter request failed',
            jupiterStatus: response.status,
            endpoint,
            fallback: true,
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      return new Response(
        JSON.stringify({
          error: data?.error || data?.message || data,
          jupiterStatus: response.status,
          endpoint,
        }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return await jsonResponse(req, data, { headers: corsHeaders })
  } catch (error: any) {
    const isDns = error.message?.includes('dns') || error.message?.includes('NotFound') || error.message?.includes('not resolve')
    const isTimeout = error.name === 'AbortError'
    const userMessage = isDns
      ? 'Jupiter API temporarily unreachable (DNS). Try again shortly.'
      : isTimeout
        ? 'Jupiter API request timed out. Try again.'
        : error.message

    console.error(`[jupiter-proxy] Error:`, error.message)
    // Return 200 with fallback flag so client SDKs don't throw and can degrade gracefully
    return new Response(
      JSON.stringify({ error: userMessage, raw: error.message, fallback: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

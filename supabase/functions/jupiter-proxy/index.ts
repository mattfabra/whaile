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

const JUPITER_SWAP_V2_URL = `${JUPITER_API_BASE}/swap/v2`
const MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

// Ações e ETFs negociados pela rota Swap V2 (espelha os endereços de src/config/xstocks.ts).
const SWAP_V2_MINTS = new Set([
  'XsQLZycSZ7QnBBdBXQaTbQdiUcbRqjNJgyBGAMzhHav',
  'Xswbpc8UqU6e1j9QZEWCjBMjyvz4twqD7PCy6j2e7jj',
  'XssvmC28hqLgtT5kf8R8eAv3mejy4XftJ6MXB8QywTa',
  'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp',
  'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB',
  'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
  'XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX',
  'XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN',
  'Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu',
  'Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg',
  'Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu',
  'XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ',
  'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W',
  'XsuxRGDzbLjnJ72v74b7p9VY6N66uYgTCyfwwRjVCJA',
  'XsgSaSvNSqLTtFuyWPBhK9196Xb9Bbdyjj4fH3cPJGo',
  'XsXcJ6GZ9kVnjqGsjBnktRcuwMBmvKWh8S93RefZ1rF',
  'XsoBhf2ufR8fTyNSjqfU71DYGaE6Z3SUGAidpzriAA4',
  'XsEH7wWfJJu2ZT3UCFeVfALnVA6CP5ur7Ee11KmzVpL',
  'XsDZMGEU8zadWFCkTtPBoPWYcUX3JHVmghnwf2Mve2q',
  'Xs7xXqkcK7K8urEqGg52SECi79dRp2cEKKuYjUePYDw',
  'XsvNBAYkrDRNhA7wPHQfX3ZUXZyZLdnCQDfHZ56bzpg',
  'XsKSh3QDynp6oms9yHjZXbZo3pKzUBoqUFKPHS2g9Bh',
  'Xs3oZwbHvqis4NYcf4YKWmEia2eC84wSiVrcYcTqpH8',
  'XsaHND8sHyfMfsWPj6kSdd5VwvCayZvjYgKmmcNL5qh',
  'XsNNMt7WTNA2sV3jrb1NNfNgapxRF5i4i6GcnTRRHts',
  'Xs4f5EbxL1bB89N7ADF7smF8fXxifJa3t6SexZufBWA',
  'XsP8GpS93XjmDg5oVVCVqZsffkWadVCqZYp4BFFJnJm',
  'Xs54CrhmpVp6uxZXwgSTegrRH2kShh88XFPzgf4BExu',
  'XsMAqkcKsUewDrzVkait4e5u4y8REgtyS7jWgCpLV2C',
  'Xs6B6zawENwAbWVi7w92rjazLuAr5Az59qgWKcNb45x',
  'XsqgsbXwWogGJsNcVZ3TyVouy2MbTkfCFhCGGGcQZ2p',
  'XsApJFV9MAktqnAc6jqzsHVujxkGm9xcSUffaBoYLKC',
  'Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ',
  'XsueG8BtpquVJX9LVLLEGuViXUungE6WmK5YZ3p3bd1',
  'XsqE9cRRpzxcGKDXj1BJ7Xmg4GRhZoyY1KpmGSxAWT2',
  'XsaBXg8dU5cPM6ehmVctMkVqoiRG2ZjMo1cyBJ3AykQ',
  'Xsv99frTRUeornyvCfvhnDesQDWuvns1M852Pez91vF',
  'Xsf9mBktVB9BSU5kf4nHxPq5hCBJ2j2ui3ecFGxPRGc',
  'XshPgPdXFRWB8tP1j82rebb2Q9rPgGX37RuqzohmArM',
  'XsafvsGtzFqqHgTnA3aPC83EAMkacU5mcGtcSayhpVV',
  'Xs151QeqTCiuKtinzfRATnUESM2xTU6V9Wy8Vy538ci',
  'Xsnuv4omNoHozR6EEW5mXkw8Nrny5rB3jVfLqi6gKMH',
  'XsjFwUPiLofddX5cWFHW35GCbXcSu1BCUGfxoQAQjeL',
  'XszvaiXGPwvk2nwb3o9C1CX4K6zH8sez11E6uyup6fe',
  'XsiRaD8qZm1P3KViowDYFS8rZ8BYT2g7ZEeyztthRye',
  'XsAsZLF4MmsvS1sDxRMrUz7REjHfwbC9UAMXSRBqgEB',
  'EWwdgGshGngcMpDV34pWZRSu5bkAuiKuKTTHKQ8ondo',
  'GRciFCqJ5y2hbiD6U5mGkohY65BZTXGuGUrCqf7ondo',
  'EN5pHc1LccUSojxb7kkyQi7v7iJN5RpDq6qz3DHondo',
  '6JLG8iUkAuqiBhL3j2ckDMDf5oWAa6awmyaWezKondo',
  'rpydAzWdCy85HEmoQkH5PVxYtDYQWjmLxgHHadxondo',
])

function swapV2Json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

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
      () => fetchWithTimeout(primaryUrl, { ...options, headers }, 3000),
      () => fetchWithTimeout(fallbackUrl, options, 3000),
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

      // ===== Swap V2 (Meta-Aggregator: order + execute) =====
      // Só para as ações e ETFs cadastrados abaixo; todo o resto segue no /swap/v1.
      case 'order': {
        const inputMint = String(params?.inputMint || '')
        const outputMint = String(params?.outputMint || '')
        const amount = String(params?.amount || '')
        const taker = params?.taker ? String(params.taker) : ''
        if (!MINT_RE.test(inputMint) || !MINT_RE.test(outputMint) || !/^[1-9][0-9]{0,24}$/.test(amount) || (taker && !MINT_RE.test(taker))) {
          return swapV2Json({ error: 'Parâmetros inválidos para a cotação.', code: 'INVALID_PARAMS' }, 400)
        }
        if (!SWAP_V2_MINTS.has(inputMint) && !SWAP_V2_MINTS.has(outputMint)) {
          return swapV2Json({ error: 'Par fora da rota Swap V2.', code: 'PAIR_NOT_ALLOWED' }, 400)
        }
        const search = new URLSearchParams({ inputMint, outputMint, amount })
        if (taker) search.set('taker', taker)
        const orderRes = await fetchWithFallback(
          `${JUPITER_SWAP_V2_URL}/order?${search.toString()}`,
          `${FALLBACK_API_BASE}/swap/v2/order?${search.toString()}`,
          {},
        )
        if (orderRes.status === 429) return swapV2Json({ rateLimited: true, jupiterStatus: 429, retryAfterSeconds: 5 }, 200)
        const orderBody = await orderRes.json().catch(() => null)
        if (!orderRes.ok || !orderBody || typeof orderBody !== 'object' || orderBody.error || !orderBody.outAmount) {
          console.warn(`[jupiter-proxy] order sem rota (${orderRes.status}):`, JSON.stringify(orderBody)?.slice(0, 300))
          return swapV2Json({ noRoute: true, jupiterStatus: orderRes.status, detail: String(orderBody?.error || orderBody?.errorMessage || '').slice(0, 200) }, 200)
        }
        return swapV2Json({ order: orderBody }, 200)
      }

      case 'execute': {
        const signedTransaction = String(params?.signedTransaction || '')
        const requestId = String(params?.requestId || '')
        if (!/^[A-Za-z0-9+/=]{100,4000}$/.test(signedTransaction) || !/^[A-Za-z0-9-]{8,80}$/.test(requestId)) {
          return swapV2Json({ error: 'Parâmetros inválidos para a execução.', code: 'INVALID_PARAMS' }, 400)
        }
        // Um único envio, sem repetir em outro host: a ordem fica guardada onde foi criada.
        const apiKey = Deno.env.get('JUPITER_API_KEY')
        const headers: Record<string, string> = { 'Content-Type': 'application/json' }
        if (apiKey) headers['x-api-key'] = apiKey
        const execRes = await fetchWithTimeout(
          `${apiKey ? JUPITER_API_BASE : FALLBACK_API_BASE}/swap/v2/execute`,
          { method: 'POST', headers, body: JSON.stringify({ signedTransaction, requestId }) },
          60_000,
        )
        const execBody = await execRes.json().catch(() => null)
        console.log(`[jupiter-proxy] execute ${execRes.status} status=${execBody?.status} code=${execBody?.code}`)
        return swapV2Json({ result: execBody, jupiterStatus: execRes.status }, 200)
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

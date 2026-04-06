const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const JUPITER_API_BASE = 'https://quote-api.jup.ag/v6'
const JUPITER_TOKEN_LIST_URL = 'https://tokens.jup.ag/tokens?tags=verified'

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
        const url = `${JUPITER_API_BASE}/quote?${searchParams.toString()}`
        console.log(`[jupiter-proxy] Quote request: ${url}`)
        response = await fetch(url)
        break
      }

      case 'swap': {
        const url = `${JUPITER_API_BASE}/swap`
        console.log(`[jupiter-proxy] Swap request`)
        response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        })
        break
      }

      case 'tokens': {
        console.log(`[jupiter-proxy] Token list request`)
        response = await fetch(JUPITER_TOKEN_LIST_URL)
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
        JSON.stringify({ error: data, jupiterStatus: response.status }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error(`[jupiter-proxy] Error:`, error.message)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

// Kamino Finance API proxy — bypasses browser CORS restrictions.
// Frontend posts { path, method, body } and we forward to api.kamino.finance.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const KAMINO_API_BASE = 'https://api.kamino.finance';

// Allow only kamino api paths to prevent SSRF
function isAllowedPath(path: string): boolean {
  if (typeof path !== 'string') return false;
  if (!path.startsWith('/')) return false;
  // Disallow protocol-like sequences
  if (path.includes('://') || path.includes('..')) return false;
  return true;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { path, method = 'GET', body, query } = await req.json();

    if (!isAllowedPath(path)) {
      return new Response(JSON.stringify({ error: 'Invalid path' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    let url = `${KAMINO_API_BASE}${path}`;
    if (query && typeof query === 'object') {
      const qs = new URLSearchParams(query as Record<string, string>).toString();
      if (qs) url += `?${qs}`;
    }

    const upstream = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: body !== undefined && method !== 'GET' && method !== 'HEAD'
        ? JSON.stringify(body)
        : undefined,
    });

    const text = await upstream.text();
    const contentType = upstream.headers.get('content-type') || 'application/json';

    return new Response(text, {
      status: upstream.status,
      headers: { ...corsHeaders, 'Content-Type': contentType },
    });
  } catch (err) {
    console.error('[kamino-proxy] error', err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});

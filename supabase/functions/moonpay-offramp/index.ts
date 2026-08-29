import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

const PUBLIC_KEY = Deno.env.get('MOONPAY_PUBLISHABLE_KEY') ?? Deno.env.get('MOONPAY_PUBLIC_KEY') ?? '';
const SECRET_KEY = Deno.env.get('MOONPAY_SECRET_KEY') ?? '';
const ENV_OVERRIDE = Deno.env.get('MOONPAY_ENV') ?? '';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function hmacBase64(message: string, key: string): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, new TextEncoder().encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? 'config');

    if (action === 'config') {
      const environment = ENV_OVERRIDE
        ? ENV_OVERRIDE
        : PUBLIC_KEY.startsWith('pk_live')
          ? 'production'
          : 'sandbox';
      return json({
        apiKey: PUBLIC_KEY,
        environment,
        configured: Boolean(PUBLIC_KEY && SECRET_KEY),
      });
    }

    if (action === 'sign') {
      if (!SECRET_KEY) return json({ error: 'MoonPay não configurado' }, 400);
      const url = String(body?.url ?? '');
      if (!url.startsWith('https://')) return json({ error: 'URL inválida' }, 400);
      let search: string;
      try {
        search = new URL(url).search;
      } catch {
        return json({ error: 'URL inválida' }, 400);
      }
      if (!search) return json({ error: 'URL sem query string' }, 400);
      const signature = await hmacBase64(search, SECRET_KEY);
      return json({ signature });
    }

    return json({ error: 'Ação desconhecida' }, 400);
  } catch (err) {
    console.error('[moonpay-offramp] error', err);
    return json({ error: 'Erro interno' }, 500);
  }
});

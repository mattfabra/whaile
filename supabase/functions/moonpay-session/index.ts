// MoonPay signed widget URL generator
// Returns a signed Buy URL the frontend can load in an iframe.
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createHmac } from 'node:crypto';

const PUBLISHABLE = Deno.env.get('MOONPAY_PUBLISHABLE_KEY') ?? '';
const SECRET = Deno.env.get('MOONPAY_SECRET_KEY') ?? '';
const ENV = (Deno.env.get('MOONPAY_ENV') ?? 'STAGING').toUpperCase();

const BASE_URL = ENV === 'PRODUCTION'
  ? 'https://buy.moonpay.com'
  : 'https://buy-sandbox.moonpay.com';

interface Body {
  walletAddress: string;
  defaultCurrencyCode?: string; // 'sol' | 'usdc_sol' | 'usdt_sol'
  baseCurrencyAmount?: number;  // amount in fiat
  baseCurrencyCode?: string;    // 'brl' | 'usd' | 'eur'
  email?: string;
  redirectURL?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  try {
    if (!PUBLISHABLE || !SECRET) {
      return new Response(JSON.stringify({ error: 'MoonPay keys not configured' }), {
        status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as Body;
    if (!body.walletAddress || typeof body.walletAddress !== 'string') {
      return new Response(JSON.stringify({ error: 'walletAddress required' }), {
        status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const defaultCcy = (body.defaultCurrencyCode ?? 'sol').toLowerCase();

    // Map every supported priority token to the same Solana address
    const walletAddresses = {
      sol: body.walletAddress,
      usdc_sol: body.walletAddress,
      usdt_sol: body.walletAddress,
    };

    const params = new URLSearchParams();
    params.set('apiKey', PUBLISHABLE);
    params.set('currencyCode', defaultCcy);
    params.set('defaultCurrencyCode', defaultCcy);
    params.set('walletAddress', body.walletAddress);
    params.set('walletAddresses', JSON.stringify(walletAddresses));
    params.set('showWalletAddressForm', 'false');
    params.set('theme', 'dark');
    params.set('colorCode', '#9945FF');

    if (body.baseCurrencyCode) params.set('baseCurrencyCode', body.baseCurrencyCode.toLowerCase());
    if (body.baseCurrencyAmount && body.baseCurrencyAmount > 0) {
      params.set('baseCurrencyAmount', String(body.baseCurrencyAmount));
    }
    if (body.email) params.set('email', body.email);
    if (body.redirectURL) params.set('redirectURL', body.redirectURL);

    const query = params.toString();
    const signature = createHmac('sha256', SECRET).update(`?${query}`).digest('base64');
    const signedQuery = `${query}&signature=${encodeURIComponent(signature)}`;
    const url = `${BASE_URL}?${signedQuery}`;

    return new Response(JSON.stringify({ url, env: ENV }), {
      status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    console.error('[moonpay-session]', err);
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

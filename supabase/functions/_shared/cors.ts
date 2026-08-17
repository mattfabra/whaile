// Shared CORS helper with origin allowlist for sensitive edge functions.
// For public/anon edge functions keep using the permissive `*` CORS.

const ALLOWED_ORIGINS = new Set<string>([
  'https://whaile.com.br',
  'https://www.whaile.com.br',
  'https://whaile-dex.lovable.app',
  'https://id-preview--6a70e386-1ffc-4629-beaf-030a79a458b9.lovable.app',
  'http://localhost:5173',
  'http://localhost:8080',
]);

const ALLOWED_HEADERS = 'authorization, x-client-info, apikey, content-type, x-cron-secret, x-internal-secret';
const ALLOWED_METHODS = 'GET, POST, OPTIONS';

export function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : 'null';
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Allow-Methods': ALLOWED_METHODS,
    'Vary': 'Origin',
  };
}

/**
 * Teste de carga da Whaile — SOMENTE LEITURA.
 *
 * Simula várias pessoas acessando ao mesmo tempo as páginas públicas e as
 * funções de leitura (preços, APY, cotação). Nenhuma operação financeira é
 * disparada: nada de swap, staking, resgate, empréstimo ou assinatura.
 *
 * Uso:
 *   BASE_URL=https://whaile.com.br LEVEL=50 k6 run scripts/load-test.k6.js
 *   LEVEL aceita 50, 200 ou 500 (pessoas simultâneas).
 */
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'https://whaile.com.br';
const SUPABASE_URL = __ENV.SUPABASE_URL || 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const ANON = __ENV.SUPABASE_ANON_KEY || '';
const LEVEL = Number(__ENV.LEVEL || 50);
const DURATION = __ENV.DURATION || '2m';

export const options = {
  stages: [
    { duration: '30s', target: Math.ceil(LEVEL / 2) },
    { duration: DURATION, target: LEVEL },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<3000'],
  },
};

const PAGES = ['/', '/earn', '/comprar-tokens', '/lending', '/wallet'];

export default function () {
  const page = PAGES[Math.floor(Math.random() * PAGES.length)];
  const res = http.get(`${BASE_URL}${page}`);
  check(res, { 'página respondeu 200': (r) => r.status === 200 });

  if (ANON) {
    const headers = {
      'Content-Type': 'application/json',
      apikey: ANON,
      Authorization: `Bearer ${ANON}`,
    };
    const apy = http.post(`${SUPABASE_URL}/functions/v1/apy-rates`, '{}', { headers });
    check(apy, { 'APY respondeu': (r) => r.status === 200 });
  }

  sleep(1 + Math.random() * 2);
}

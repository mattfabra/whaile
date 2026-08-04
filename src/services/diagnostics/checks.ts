/**
 * Diagnóstico da Whaile — checagens somente-leitura.
 *
 * Regras:
 * - NENHUMA checagem assina ou envia transação. Só leitura e cotação (`quote`).
 * - Nada de mock: se o serviço externo estiver fora, a linha fica vermelha.
 */
import { getSolanaConnection, getSolanaRpcUrl } from '@/services/solana/rpc';
import { jupiterService } from '@/services/solana/jupiterService';
import { getLiquidityPoolsInfo, LIQUIDITY_POOL_KEYS } from '@/services/solana/meteoraLiquidity';
import { getLiveApyRates } from '@/hooks/useLiveApyRates';
import { XSTOCKS } from '@/config/xstocks';

export type CheckStatus = 'idle' | 'running' | 'ok' | 'warn' | 'fail';

export interface CheckResult {
  status: Exclude<CheckStatus, 'idle' | 'running'>;
  detail: string;
  durationMs: number;
}

export interface DiagnosticCheck {
  id: string;
  group: 'Infraestrutura' | 'Funções do servidor' | 'Cotações (sem assinar)';
  label: string;
  run: () => Promise<{ status: 'ok' | 'warn'; detail: string }>;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;

async function pingFunction(name: string, body: Record<string, unknown>) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (res.status >= 500) {
    throw new Error(`HTTP ${res.status} — ${text.slice(0, 180)}`);
  }
  return { status: res.status, text };
}

/**
 * Checagem de disponibilidade sem efeito colateral.
 *
 * Importante: não dá para disparar um OPTIONS "na mão" pelo navegador — os
 * headers Access-Control-Request-* são proibidos e um OPTIONS manual vira ele
 * mesmo um pedido não simples, que o gateway rejeita antes de chegar na função
 * (era daí o "Failed to fetch" falso).
 *
 * Aqui usamos um POST simples (Content-Type text/plain, sem headers custom),
 * que não gera preflight. Qualquer resposta HTTP prova que a função está
 * publicada e que a origem está liberada; 4xx é esperado porque o corpo é vazio.
 */
async function probeFunction(name: string, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: '{}',
      signal: ctrl.signal,
    });
    await res.text().catch(() => '');
    return res.status;
  } catch (e) {
    const msg = (e as Error)?.message || String(e);
    if (msg.toLowerCase().includes('abort')) throw new Error('sem resposta em 12s');
    throw new Error(`${msg} (função fora do ar ou origem bloqueada no CORS)`);
  } finally {
    clearTimeout(timer);
  }
}

function describeProbe(status: number): CheckResult {
  if (status >= 500) {
    return { status: 'warn', detail: `responde, mas devolveu HTTP ${status} com corpo vazio (esperado em algumas funções)` };
  }
  return { status: 'ok', detail: `publicada e liberada no CORS (HTTP ${status})` };
}

export const DIAGNOSTIC_CHECKS: DiagnosticCheck[] = [
  // ---------------------------------------------------------------- infra
  {
    id: 'rpc',
    group: 'Infraestrutura',
    label: 'RPC Solana (Helius via proxy)',
    run: async () => {
      const conn = getSolanaConnection();
      const slot = await conn.getSlot('confirmed');
      if (!slot || slot <= 0) throw new Error('slot inválido');
      return { status: 'ok', detail: `slot ${slot.toLocaleString('pt-BR')} · ${getSolanaRpcUrl().replace(SUPABASE_URL, '')}` };
    },
  },
  {
    id: 'usdbrl',
    group: 'Infraestrutura',
    label: 'Cotação USD/BRL (AwesomeAPI)',
    run: async () => {
      const res = await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL');
      const data = await res.json();
      const bid = parseFloat(data?.USDBRL?.bid);
      if (!bid || bid <= 0) throw new Error('resposta sem cotação');
      if (bid < 3 || bid > 15) return { status: 'warn', detail: `valor fora da faixa esperada: R$ ${bid}` };
      return { status: 'ok', detail: `1 USD = R$ ${bid.toFixed(4)}` };
    },
  },
  {
    id: 'token-list',
    group: 'Infraestrutura',
    label: 'Lista de tokens Jupiter',
    run: async () => {
      const list = await jupiterService.loadTokenList();
      if (!list.length) throw new Error('lista vazia');
      // Só os pares base precisam estar na lista de exibição. USDY, PAXG, bSOL,
      // jitoSOL e xStocks são resolvidos por mint na hora da cotação — as
      // checagens de cotação abaixo é que provam se eles estão negociáveis.
      const missing = ['SOL', 'USDC', 'USDT'].filter(
        (s) => !list.some((t) => t.symbol.toUpperCase() === s.toUpperCase()),
      );
      if (missing.length) return { status: 'warn', detail: `${list.length} tokens · ausentes: ${missing.join(', ')}` };
      return { status: 'ok', detail: `${list.length} tokens carregados` };
    },
  },
  {
    id: 'apy',
    group: 'Infraestrutura',
    label: 'APYs ao vivo (Sanctum / Kamino / DeFiLlama)',
    run: async () => {
      const rates = await getLiveApyRates();
      const stale = rates.source?.note === 'fallback-client';
      const detail = `bSOL ${rates.staking.bsol}% · jitoSOL ${rates.staking.jitosol}% · USDY ${rates.rwa.ondoUsdy}%`;
      return stale
        ? { status: 'warn', detail: `usando fallback estático — ${detail}` }
        : { status: 'ok', detail };
    },
  },
  {
    id: 'meteora-pools',
    group: 'Infraestrutura',
    label: 'Pools Meteora DLMM',
    run: async () => {
      const pools = await getLiquidityPoolsInfo();
      const live = pools.filter((p) => (p.tvl ?? 0) > 0);
      if (!live.length) throw new Error('nenhum pool com TVL — API Meteora provavelmente fora');
      const missing = pools.filter((p) => !((p.tvl ?? 0) > 0)).map((p) => p.name);
      return {
        status: live.length === LIQUIDITY_POOL_KEYS.length ? 'ok' : 'warn',
        detail:
          live.length === LIQUIDITY_POOL_KEYS.length
            ? `${live.length}/${LIQUIDITY_POOL_KEYS.length} pools com dados`
            : `${live.length}/${LIQUIDITY_POOL_KEYS.length} pools com TVL — sem dado da API: ${missing.join(', ')} (o depósito continua funcionando; só o TVL não aparece)`,
      };
    },
  },

  // ------------------------------------------------------ edge functions
  {
    id: 'fn-jupiter-proxy',
    group: 'Funções do servidor',
    label: 'jupiter-proxy',
    run: async () => {
      const { status } = await pingFunction('jupiter-proxy', { endpoint: 'quote', params: {} });
      return { status: 'ok', detail: `respondeu HTTP ${status}` };
    },
  },
  {
    id: 'fn-solana-rpc-proxy',
    group: 'Funções do servidor',
    label: 'solana-rpc-proxy',
    run: async () => {
      const { status } = await pingFunction('solana-rpc-proxy', {
        jsonrpc: '2.0', id: 1, method: 'getHealth', params: [],
      });
      return { status: 'ok', detail: `respondeu HTTP ${status}` };
    },
  },
  {
    id: 'fn-apy-rates',
    group: 'Funções do servidor',
    label: 'apy-rates',
    run: async () => {
      const { status } = await pingFunction('apy-rates', {});
      return { status: 'ok', detail: `respondeu HTTP ${status}` };
    },
  },
  {
    id: 'fn-kamino-ktx',
    group: 'Funções do servidor',
    label: 'kamino-ktx',
    run: async () => {
      const status = await preflightFunction('kamino-ktx');
      return { status: 'ok', detail: `publicada e liberada no CORS (HTTP ${status})` };
    },
  },
  {
    id: 'fn-alfred-chat',
    group: 'Funções do servidor',
    label: 'alfred-chat (health-check)',
    run: async () => {
      const { status } = await pingFunction('alfred-chat', { healthCheck: true });
      return { status: 'ok', detail: `respondeu HTTP ${status}` };
    },
  },
  {
    id: 'fn-alfred-tts',
    group: 'Funções do servidor',
    label: 'alfred-tts',
    run: async () => {
      const status = await preflightFunction('alfred-tts');
      return { status: 'ok', detail: `publicada e liberada no CORS (HTTP ${status})` };
    },
  },
  {
    id: 'fn-alfred-stt',
    group: 'Funções do servidor',
    label: 'alfred-stt',
    run: async () => {
      const status = await preflightFunction('alfred-stt');
      return { status: 'ok', detail: `publicada e liberada no CORS (HTTP ${status})` };
    },
  },

  // --------------------------------------------------------------- quotes
  {
    id: 'quote-swap',
    group: 'Cotações (sem assinar)',
    label: 'Swap SOL → USDC',
    run: async () => {
      await jupiterService.loadTokenList();
      const q = await jupiterService.getQuote('SOL', 'USDC', 0.05);
      if (!q) throw new Error('sem rota');
      return { status: 'ok', detail: `0,05 SOL ≈ ${q.outputAmount.toFixed(2)} USDC` };
    },
  },
  {
    id: 'quote-bsol',
    group: 'Cotações (sem assinar)',
    label: 'Staking Clássico (SOL → bSOL)',
    run: async () => {
      await jupiterService.loadTokenList();
      const q = await jupiterService.getQuote('SOL', 'bSOL', 0.05);
      if (!q) throw new Error('sem rota');
      return { status: 'ok', detail: `0,05 SOL ≈ ${q.outputAmount.toFixed(5)} bSOL` };
    },
  },
  {
    id: 'quote-jitosol',
    group: 'Cotações (sem assinar)',
    label: 'Staking Premium (SOL → jitoSOL)',
    run: async () => {
      await jupiterService.loadTokenList();
      const q = await jupiterService.getQuote('SOL', 'jitoSOL', 0.05);
      if (!q) throw new Error('sem rota');
      return { status: 'ok', detail: `0,05 SOL ≈ ${q.outputAmount.toFixed(5)} jitoSOL` };
    },
  },
  {
    id: 'quote-usdy',
    group: 'Cotações (sem assinar)',
    label: 'Dólar Rendendo (USDC → USDY)',
    run: async () => {
      await jupiterService.loadTokenList();
      const q = await jupiterService.getQuote('USDC', 'USDY', 10);
      if (!q) throw new Error('sem rota');
      return { status: 'ok', detail: `10 USDC ≈ ${q.outputAmount.toFixed(4)} USDY` };
    },
  },
  {
    id: 'quote-paxg',
    group: 'Cotações (sem assinar)',
    label: 'Ouro Digital (USDC → PAXG)',
    run: async () => {
      await jupiterService.loadTokenList();
      const q = await jupiterService.getQuote('USDC', 'PAXG', 20);
      if (!q) throw new Error('sem rota');
      return { status: 'ok', detail: `20 USDC ≈ ${q.outputAmount.toFixed(6)} PAXG` };
    },
  },
  {
    id: 'quote-xstocks',
    group: 'Cotações (sem assinar)',
    label: 'Ações tokenizadas (amostra de xStocks)',
    run: async () => {
      await jupiterService.loadTokenList();
      const sample = XSTOCKS.slice(0, 4);
      const results = await Promise.all(
        sample.map(async (s) => {
          try {
            const q = await jupiterService.getQuote('USDC', s.symbol, 20);
            return { symbol: s.symbol, ok: !!q };
          } catch {
            return { symbol: s.symbol, ok: false };
          }
        }),
      );
      const bad = results.filter((r) => !r.ok).map((r) => r.symbol);
      if (bad.length === results.length) throw new Error(`nenhuma cotação: ${bad.join(', ')}`);
      if (bad.length) return { status: 'warn', detail: `sem cotação: ${bad.join(', ')}` };
      return { status: 'ok', detail: `${results.length} ações com cotação` };
    },
  },
];

export async function runCheck(check: DiagnosticCheck): Promise<CheckResult> {
  const started = performance.now();
  try {
    const { status, detail } = await check.run();
    return { status, detail, durationMs: Math.round(performance.now() - started) };
  } catch (e) {
    return {
      status: 'fail',
      detail: (e as Error)?.message || String(e),
      durationMs: Math.round(performance.now() - started),
    };
  }
}

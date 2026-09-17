/**
 * Cotação (SOL por token) dos tokens de staking líquido — bSOL e jitoSOL.
 *
 * Somente LEITURA de saldo/rendimento. Nenhuma operação financeira usa este
 * módulo: depósitos e resgates continuam usando as cotações da Jupiter no
 * momento da transação.
 *
 * Motivo: quando a cotação falhava, o código antigo caía para um valor fixo
 * (1.02 / 1.03) muito abaixo do real (~1.30). Isso encolhia o valor exibido da
 * posição e zerava o rendimento, mesmo com os tokens intactos na carteira.
 * Agora guardamos a última cotação válida e nunca usamos um número menor sem
 * necessidade.
 */

const SUPABASE_URL = 'https://ugbpfywxmeiiouwjoowz.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc';

const SOL_MINT = 'So11111111111111111111111111111111111111112';

// Um LST nunca vale menos que 1 SOL nem, na prática, mais que 2 SOL.
const MIN_RATE = 1.0;
const MAX_RATE = 2.0;
const TTL_MS = 60_000;
const STORAGE_PREFIX = 'whaile:lst-rate:';

type CacheEntry = { rate: number; at: number };
const memoryCache: Record<string, CacheEntry> = {};
const inflight: Record<string, Promise<number>> = {};

const isValid = (value: unknown): value is number => {
  const n = Number(value);
  return Number.isFinite(n) && n >= MIN_RATE && n <= MAX_RATE;
};

const readPersisted = (mint: string): number | null => {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${mint}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValid(parsed?.rate) ? Number(parsed.rate) : null;
  } catch {
    return null;
  }
};

const persist = (mint: string, rate: number) => {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${mint}`, JSON.stringify({ rate, at: Date.now() }));
  } catch {
    /* storage indisponível — cache em memória já cobre a sessão */
  }
};

const fetchRate = async (mint: string): Promise<number | null> => {
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/jupiter-proxy`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ endpoint: 'price', params: { ids: mint, vsToken: SOL_MINT } }),
    });
    const data = await response.json();
    if (!response.ok || data?.error) return null;
    const price = data?.data?.[mint]?.price;
    return isValid(price) ? Number(price) : null;
  } catch {
    return null;
  }
};

/**
 * Retorna quantos SOL vale 1 token do LST informado.
 * `lastResort` só é usado quando nunca houve uma cotação válida neste dispositivo.
 */
export const getLstExchangeRate = async (mint: string, lastResort: number): Promise<number> => {
  const cached = memoryCache[mint];
  if (cached && Date.now() - cached.at < TTL_MS) return cached.rate;

  if (!inflight[mint]) {
    inflight[mint] = (async () => {
      let rate = await fetchRate(mint);
      if (rate === null) rate = await fetchRate(mint); // uma segunda tentativa curta
      if (rate === null) {
        const persisted = readPersisted(mint);
        if (persisted !== null) {
          console.warn(`[lstExchangeRate] cotação indisponível para ${mint}; usando última válida`, persisted);
          return persisted;
        }
        console.warn(`[lstExchangeRate] sem cotação e sem histórico para ${mint}; usando ${lastResort}`);
        return lastResort;
      }
      memoryCache[mint] = { rate, at: Date.now() };
      persist(mint, rate);
      return rate;
    })().finally(() => {
      delete inflight[mint];
    });
  }

  return inflight[mint];
};

/**
 * pendingLendingLedger — registro local (por carteira) dos valores recém
 * emprestados no Kamino.
 *
 * Motivo: o token sai da carteira no instante da transação, mas a leitura da
 * posição no Kamino (e o registro no banco) pode demorar alguns segundos ou
 * minutos. Sem isso, o Portfolio Value cai temporariamente pelo valor
 * emprestado, como se o dinheiro tivesse sumido.
 *
 * A entrada é descartada assim que a posição on-chain já cobre o valor, ou
 * automaticamente após 24h.
 */

const KEY = 'whaile:pending-lending';
const TTL_MS = 24 * 60 * 60 * 1000;

interface Entry {
  wallet: string;
  token: string;
  amount: number;
  at: number;
}

function readAll(): Entry[] {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? (JSON.parse(raw) as Entry[]) : [];
    const now = Date.now();
    return Array.isArray(list) ? list.filter((e) => e && now - e.at < TTL_MS) : [];
  } catch {
    return [];
  }
}

function writeAll(list: Entry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* storage indisponível */
  }
}

/** Registra um empréstimo recém enviado (depósito no Kamino). */
export function recordPendingLending(wallet: string, token: string, amount: number) {
  if (!wallet || !token || !(amount > 0)) return;
  const list = readAll();
  list.push({ wallet, token: token.toUpperCase(), amount, at: Date.now() });
  writeAll(list);
}

/** Soma pendente por token para a carteira informada. */
export function getPendingLendingByToken(wallet: string): Map<string, number> {
  const map = new Map<string, number>();
  if (!wallet) return map;
  for (const e of readAll()) {
    if (e.wallet !== wallet) continue;
    map.set(e.token, (map.get(e.token) || 0) + e.amount);
  }
  return map;
}

/** Limpa o pendente de um token (posição já confirmada ou resgatada). */
export function clearPendingLending(wallet: string, token: string) {
  const t = token.toUpperCase();
  writeAll(readAll().filter((e) => !(e.wallet === wallet && e.token === t)));
}

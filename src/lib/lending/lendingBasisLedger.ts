/**
 * lendingBasisLedger — base de cálculo (principal) dos empréstimos Kamino,
 * guardada no próprio aparelho, por carteira e token.
 *
 * Serve como fonte do "quanto eu coloquei" quando o registro no banco não
 * está disponível. Sem ele, o principal fica 0 e o rendimento apareceria
 * como se TODO o valor emprestado fosse lucro — que é justamente o erro que
 * este arquivo evita.
 *
 * Não tem expiração: o principal só muda quando há depósito ou resgate.
 */

const KEY = 'whaile:lending-basis';

type Store = Record<string, number>; // `${wallet}:${TOKEN}` -> principal

function readStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Store) : {};
  } catch {
    return {};
  }
}

function writeStore(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage indisponível */
  }
}

const k = (wallet: string, token: string) => `${wallet}:${token.toUpperCase()}`;

/** Soma ao principal após um depósito confirmado. */
export function addLendingBasis(wallet: string, token: string, amount: number) {
  if (!wallet || !token || !(amount > 0)) return;
  const store = readStore();
  store[k(wallet, token)] = (store[k(wallet, token)] || 0) + amount;
  writeStore(store);
}

/** Subtrai do principal após um resgate confirmado (ou zera no resgate total). */
export function reduceLendingBasis(wallet: string, token: string, amount: number | 'all') {
  if (!wallet || !token) return;
  const store = readStore();
  const key = k(wallet, token);
  if (amount === 'all') {
    delete store[key];
  } else {
    const next = (store[key] || 0) - (amount > 0 ? amount : 0);
    if (next > 1e-9) store[key] = next;
    else delete store[key];
  }
  writeStore(store);
}

/** Principal conhecido por token para a carteira informada. */
export function getLendingBasisByToken(wallet: string): Map<string, number> {
  const map = new Map<string, number>();
  if (!wallet) return map;
  const store = readStore();
  for (const [key, value] of Object.entries(store)) {
    const [w, token] = key.split(':');
    if (w !== wallet || !(Number(value) > 0)) continue;
    map.set(token, Number(value));
  }
  return map;
}

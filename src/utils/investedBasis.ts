/**
 * investedBasis — base de custo (valor investido em reais) CONGELADA localmente.
 *
 * Alguns registros antigos não têm `amount_brl` gravado no banco. Sem isso, o
 * card recalcula o "Investido" pelo preço do token × câmbio de hoje, e o número
 * fica oscilando a cada visita (ex.: R$ 30,65 → R$ 30,66).
 *
 * Aqui gravamos, na PRIMEIRA vez que enxergamos a posição com valor, o valor em
 * reais e reutilizamos sempre o mesmo daí em diante. Mesma ideia do
 * `positionFirstSeen`, só que para dinheiro.
 */
import { pushPositionBasis, clearPositionBasisRemote } from "@/lib/sync/positionBasisSync";

const STORAGE_KEY = "whaile:invested-basis";

type Store = Record<string, number>;

const readStore = (): Store => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
};

const writeStore = (store: Store) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* noop */
  }
};

const makeKey = (wallet: string | null | undefined, assetKey: string) =>
  `${(wallet || "anon").toLowerCase()}::${assetKey}`;

/**
 * Retorna a base congelada em reais. Se ainda não existir e `brlValue` for
 * válido (> 0), grava e devolve esse valor.
 */
export function getOrSetInvestedBrl(
  wallet: string | null | undefined,
  assetKey: string,
  brlValue: number | null | undefined,
): number | null {
  const store = readStore();
  const key = makeKey(wallet, assetKey);
  const existing = store[key];
  if (typeof existing === "number" && existing > 0) return existing;
  if (!brlValue || brlValue <= 0 || !Number.isFinite(brlValue)) return null;
  store[key] = brlValue;
  writeStore(store);
  // Espelha na carteira para o valor ser o mesmo em qualquer dispositivo.
  pushPositionBasis(wallet, assetKey, { investedBrl: brlValue });
  return brlValue;
}

/** Limpa a base congelada (chamar após resgate total). */
export function clearInvestedBrl(wallet: string | null | undefined, assetKey: string) {
  const store = readStore();
  const key = makeKey(wallet, assetKey);
  if (key in store) {
    delete store[key];
    writeStore(store);
  }
  clearPositionBasisRemote(wallet, assetKey);
}

/**
 * Resolve o "Investido" em reais dando prioridade ao histórico do banco.
 * Se o banco não tiver, congela o valor atual localmente.
 */
export function resolveInvestedBrl(
  wallet: string | null | undefined,
  assetKey: string,
  frozenFromDb: number | null | undefined,
  liveBrlValue: number | null | undefined,
): number | null {
  if (frozenFromDb && frozenFromDb > 0) return frozenFromDb;
  return getOrSetInvestedBrl(wallet, assetKey, liveBrlValue);
}

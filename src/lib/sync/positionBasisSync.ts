/**
 * positionBasisSync — espelha no servidor a base de custo ("Investido") e a
 * data de início de cada posição.
 *
 * Antes esses dados viviam só no localStorage: ao abrir a Whaile no celular,
 * o app congelava uma base nova e o rendimento aparecia diferente do
 * computador. Agora a fonte é a carteira (tabela `wallet_position_basis`),
 * e o localStorage passa a ser apenas cache local para leitura síncrona.
 */
import { supabase } from "@/integrations/supabase/client";

const BASIS_KEY = "whaile:invested-basis";
const FIRST_SEEN_KEY = "whaile:position-first-seen";

type Store = Record<string, any>;

const read = (key: string): Store => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const write = (key: string, store: Store) => {
  try {
    localStorage.setItem(key, JSON.stringify(store));
  } catch {
    /* noop */
  }
};

const makeKey = (wallet: string | null | undefined, assetKey: string) =>
  `${(wallet || "anon").toLowerCase()}::${assetKey}`;

/** Grava (sem bloquear a UI) a base de custo/data no servidor. */
export function pushPositionBasis(
  wallet: string | null | undefined,
  assetKey: string,
  patch: { investedBrl?: number | null; firstSeenAt?: string | null; startedAt?: string | null },
) {
  if (!wallet) return;
  void (async () => {
    try {
      const payload: Record<string, unknown> = {
        wallet_address: wallet,
        asset_key: assetKey,
      };
      if (patch.investedBrl != null) payload.invested_brl = patch.investedBrl;
      if (patch.firstSeenAt) payload.first_seen_at = patch.firstSeenAt;
      if (patch.startedAt) payload.started_at = patch.startedAt;

      await supabase
        .from("wallet_position_basis" as any)
        .upsert(payload as any, { onConflict: "wallet_address,asset_key" });
    } catch {
      /* offline / sem sessão: o cache local segue valendo */
    }
  })();
}

/** Remove o registro do servidor (usar após resgate total). */
export function clearPositionBasisRemote(wallet: string | null | undefined, assetKey: string) {
  if (!wallet) return;
  void (async () => {
    try {
      await supabase
        .from("wallet_position_basis" as any)
        .delete()
        .eq("wallet_address", wallet)
        .eq("asset_key", assetKey);
    } catch {
      /* noop */
    }
  })();
}

/**
 * Puxa o que já existe no servidor para o cache local e sobe o que só existe
 * localmente. Chamado ao conectar a carteira, antes dos cards calcularem.
 */
export async function hydratePositionBasis(wallet: string | null | undefined): Promise<void> {
  if (!wallet) return;

  const { data, error } = await supabase
    .from("wallet_position_basis" as any)
    .select("asset_key, invested_brl, first_seen_at, started_at")
    .eq("wallet_address", wallet);

  if (error) return;

  const basis = read(BASIS_KEY);
  const seen = read(FIRST_SEEN_KEY);
  const remoteKeys = new Set<string>();

  for (const row of (data || []) as any[]) {
    remoteKeys.add(row.asset_key);
    const bKey = makeKey(wallet, row.asset_key);
    // O servidor manda: é a mesma conta em qualquer dispositivo.
    if (row.invested_brl != null) basis[bKey] = Number(row.invested_brl);
    if (row.first_seen_at) seen[bKey] = new Date(row.first_seen_at).toISOString();
    if (row.started_at) seen[makeKey(wallet, `date::${row.asset_key}`)] = new Date(row.started_at).toISOString();
  }

  write(BASIS_KEY, basis);
  write(FIRST_SEEN_KEY, seen);

  // Sobe o que este dispositivo já tinha e o servidor ainda não conhece.
  const prefix = `${wallet.toLowerCase()}::`;
  const localAssetKeys = new Set<string>();
  for (const key of [...Object.keys(basis), ...Object.keys(seen)]) {
    if (!key.startsWith(prefix)) continue;
    const assetKey = key.slice(prefix.length).replace(/^date::/, "");
    localAssetKeys.add(assetKey);
  }

  for (const assetKey of localAssetKeys) {
    if (remoteKeys.has(assetKey)) continue;
    pushPositionBasis(wallet, assetKey, {
      investedBrl: basis[makeKey(wallet, assetKey)] ?? null,
      firstSeenAt: seen[makeKey(wallet, assetKey)] ?? null,
      startedAt: seen[makeKey(wallet, `date::${assetKey}`)] ?? null,
    });
  }
}

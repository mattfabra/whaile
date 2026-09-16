/**
 * Registra a carteira ativa como pertencente à conta.
 *
 * O perfil guarda apenas a primeira carteira (a Whaile Wallet) e não pode ser
 * alterado depois. Quando a pessoa entra pelo app da Phantom, a carteira ativa
 * é outra e o servidor recusava as operações ("Wallet does not match
 * authenticated user"). Aqui a carteira ativa fica vinculada à conta, sem
 * mexer no perfil.
 */
import { supabase } from "@/integrations/supabase/client";

const registered = new Set<string>();

export async function registerActiveWallet(
  userId: string,
  walletAddress: string,
  source: string = "external",
): Promise<void> {
  if (!userId || !walletAddress) return;
  const key = `${userId}:${walletAddress}`;
  if (registered.has(key)) return;
  registered.add(key);

  try {
    const { error } = await supabase
      .from("user_wallets" as any)
      .upsert(
        { user_id: userId, wallet_address: walletAddress, source } as any,
        { onConflict: "wallet_address", ignoreDuplicates: true },
      );
    if (error) registered.delete(key);
  } catch {
    registered.delete(key);
  }
}

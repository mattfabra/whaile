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
import { canProveWalletOwnership, proveWalletOwnership } from "@/lib/wallet/walletProof";

const registered = new Set<string>();

export async function registerActiveWallet(
  userId: string,
  walletAddress: string,
  source: string = "external",
): Promise<boolean> {
  if (!userId || !walletAddress) return false;
  const key = `${userId}:${walletAddress}`;
  if (registered.has(key)) return true;
  registered.add(key);

  try {
    // Caminho principal: função no servidor que assume a carteira para a conta
    // atual mesmo se ela já estiver registrada em uma conta antiga.
    const { data: linked, error: rpcError } = await supabase.rpc(
      "link_active_wallet" as any,
      { _wallet: walletAddress, _source: source } as any,
    );
    if (!rpcError && linked === true) return true;

    // Modo estrito do servidor: assumir a carteira exige provar que ela é sua
    // (assinatura de uma mensagem, sem transação). Só chega aqui quando o
    // servidor recusou o vínculo; com o modo desligado o passo acima já basta.
    if (!rpcError && linked === false && canProveWalletOwnership()) {
      const proved = await proveWalletOwnership(userId, walletAddress);
      if (proved) {
        const { data: relinked, error: relinkError } = await supabase.rpc(
          "link_active_wallet" as any,
          { _wallet: walletAddress, _source: source } as any,
        );
        if (!relinkError && relinked === true) return true;
      }
    }

    const { data, error } = await supabase
      .from("user_wallets" as any)
      .insert(
        { user_id: userId, wallet_address: walletAddress, source } as any,
      )
      .select("wallet_address")
      .maybeSingle();

    if (!error && data) return true;

    // A linha pode já pertencer a esta mesma conta. Confirme isso em vez de
    // tratar um conflito UNIQUE como sucesso silencioso.
    const { data: existing, error: readError } = await supabase
      .from("user_wallets" as any)
      .select("wallet_address")
      .eq("user_id", userId)
      .eq("wallet_address", walletAddress)
      .maybeSingle();

    if (!readError && existing) return true;
    registered.delete(key);
    return false;
  } catch {
    registered.delete(key);
    return false;
  }
}

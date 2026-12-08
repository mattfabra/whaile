/**
 * Prova de posse da carteira por assinatura de mensagem.
 *
 * O servidor (função `wallet-proof`) emite um desafio, a carteira assina o texto
 * (nada é enviado à rede e nenhuma transação é autorizada) e o servidor valida a
 * assinatura. Só é usada quando o modo estrito do banco está ligado; com o modo
 * desligado nada aqui é chamado.
 */
import bs58 from "bs58";
import { supabase } from "@/integrations/supabase/client";

export type WalletMessageSigner = (address: string, message: Uint8Array) => Promise<Uint8Array>;

let messageSigner: WalletMessageSigner | null = null;
const inFlight = new Map<string, Promise<boolean>>();
const recentlyProved = new Map<string, number>();

// O servidor aceita a prova por 10 minutos; reaproveitamos por 8 para não pedir
// assinatura duas vezes seguidas.
const PROOF_REUSE_MS = 8 * 60_000;

/** Chamado por um componente dentro dos providers da carteira (ver WalletProofSigner). */
export function registerWalletMessageSigner(signer: WalletMessageSigner | null): void {
  messageSigner = signer;
}

export function canProveWalletOwnership(): boolean {
  return messageSigner !== null;
}

async function runProof(userId: string, address: string): Promise<boolean> {
  const signer = messageSigner;
  if (!signer) return false;

  try {
    const { data: challenge, error } = await supabase.functions.invoke("wallet-proof", {
      body: { action: "nonce", wallet: address },
    });
    if (error || !challenge?.nonce || typeof challenge?.message !== "string") return false;

    const signature = await signer(address, new TextEncoder().encode(challenge.message));

    const { data: result, error: verifyError } = await supabase.functions.invoke("wallet-proof", {
      body: {
        action: "verify",
        wallet: address,
        nonce: challenge.nonce,
        signature: bs58.encode(signature),
      },
    });
    if (verifyError || result?.ok !== true) return false;

    recentlyProved.set(`${userId}:${address}`, Date.now());
    return true;
  } catch (error) {
    console.warn("[walletProof] não foi possível provar a posse da carteira:", error);
    return false;
  }
}

/** Retorna true quando o servidor confirmou que o usuário controla a carteira. */
export function proveWalletOwnership(userId: string, address: string): Promise<boolean> {
  const key = `${userId}:${address}`;
  const last = recentlyProved.get(key);
  if (last && Date.now() - last < PROOF_REUSE_MS) return Promise.resolve(true);

  const pending = inFlight.get(key);
  if (pending) return pending;

  const task = runProof(userId, address).finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, task);
  return task;
}

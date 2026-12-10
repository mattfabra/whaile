/**
 * Resgate Kamino com varredura de resto.
 *
 * Ao resgatar "tudo"/"máximo", o Kamino resolve o saldo no momento em que a
 * transação é montada. Entre a montagem e a execução os juros continuam
 * pingando, então sempre sobrava uma poeira na posição. Aqui repetimos o
 * resgate total até a posição ficar realmente zerada (ou até o resto ficar
 * abaixo do custo de rede), de forma compartilhada por tela, Whaile e WhatsApp.
 */
import { PublicKey, VersionedTransaction } from '@solana/web3.js';
import {
  buildKaminoWithdraw,
  sendSignedTx,
  fetchKaminoObligation,
  invalidateKaminoObligation,
} from './kaminoKtx';

export type SignFn = (tx: VersionedTransaction) => Promise<VersionedTransaction>;

export interface KaminoWithdrawResult {
  success: boolean;
  txSignature?: string;
  /** Assinaturas de todas as passadas (a principal + as varreduras). */
  signatures: string[];
  /** Quanto ficou na posição após a última leitura on-chain. */
  leftover: number;
  /** Quanto havia na posição antes do resgate (leitura on-chain). */
  onchainBefore: number;
  error?: string;
  /** true quando a posição já estava 100% liquidada no protocolo. */
  alreadyClosed?: boolean;
}

/**
 * Só paramos quando a posição está zerada de verdade. O limite abaixo é a menor
 * unidade representável do token (1 lamport / 1 unidade de 6 casas): abaixo
 * disso não existe valor a resgatar. Nada é descartado — o que sobrar continua
 * na posição do usuário e é resgatado na varredura seguinte.
 */
const DUST: Record<string, number> = { USDC: 1e-6, USDT: 1e-6, SOL: 1e-9 };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function readOnchain(wallet: string, token: string): Promise<number | null> {
  invalidateKaminoObligation(wallet);
  const ob = await fetchKaminoObligation(wallet, true);
  if (!ob.ok) return null;
  return ob.deposits.find((d) => d.token === token)?.amount ?? 0;
}

async function withdrawOnce(
  wallet: string,
  token: string,
  amount: number | 'all',
  sign: SignFn,
  onSignature?: (sig: string) => void,
): Promise<{ success: boolean; txSignature?: string; error?: string }> {
  const tx = await buildKaminoWithdraw(new PublicKey(wallet), amount, token);
  const signed = await sign(tx);
  return sendSignedTx(signed, onSignature);
}

/**
 * Executa o resgate. Com `amount === 'all'` (ou pedido >= 99,5% do saldo),
 * repete o resgate total até sobrar apenas poeira.
 */
export async function executeKaminoWithdraw(params: {
  wallet: string;
  token: string;
  amount: number | 'all';
  sign: SignFn;
  onSignature?: (sig: string) => void;
  /** Saldo registrado da posição; usado quando a leitura on-chain atrasa. */
  recordedAmount?: number;
  /** Tentativas extras de varredura do resto. */
  maxSweeps?: number;
}): Promise<KaminoWithdrawResult> {
  const { wallet, token, sign, onSignature, maxSweeps = 0 } = params;
  const recorded = params.recordedAmount ?? 0;
  const signatures: string[] = [];

  let before = await readOnchain(wallet, token);
  // Atraso de indexação: relê do zero antes de desistir.
  for (let i = 0; i < 3 && (before === null || before <= 0); i++) {
    await sleep(1000);
    before = await readOnchain(wallet, token);
  }
  // Posição registrada com saldo: tenta o resgate com o saldo registrado.
  // Se o protocolo recusar, a transação falha e nada sai da carteira.
  const fallbackToRecorded = (before === null || before <= 0) && recorded > 0;
  if (fallbackToRecorded) before = null;
  const onchainBefore = before ?? (fallbackToRecorded ? recorded : 0);

  if (before !== null && before <= 0) {
    // Posição já zerada no protocolo: resgate anterior concluiu 100%.
    invalidateKaminoObligation(wallet);
    return { success: true, signatures, leftover: 0, onchainBefore: 0, alreadyClosed: true };
  }

  const dust = DUST[token] ?? 0.0001;
  const isAll =
    params.amount === 'all' ||
    (typeof params.amount === 'number' && onchainBefore > 0 && params.amount >= onchainBefore * 0.995);

  let first: { success: boolean; txSignature?: string; error?: string };
  try {
    first = await withdrawOnce(
      wallet,
      token,
      isAll ? 'all' : Math.min(params.amount as number, before ?? (params.amount as number)),
      sign,
      onSignature,
    );
  } catch (e: any) {
    if (/No deposited/i.test(String(e?.message || ''))) {
      // Só marca "já fechada" se a releitura on-chain confirmar zero — falha
      // transitória de build/RPC não pode apagar custo/registros.
      const again = await readOnchain(wallet, token);
      if (again !== null && again <= 0) {
        invalidateKaminoObligation(wallet);
        return { success: true, signatures, leftover: 0, onchainBefore, alreadyClosed: true };
      }
      return {
        success: false,
        signatures,
        leftover: again ?? onchainBefore,
        onchainBefore,
        error: 'Não foi possível confirmar o saldo da posição. Tente novamente.',
      };
    }
    throw e;
  }
  if (!first.success) {
    return {
      success: false,
      signatures,
      leftover: onchainBefore,
      onchainBefore,
      error: first.error || 'Erro ao resgatar',
    };
  }
  if (first.txSignature) signatures.push(first.txSignature);

  if (!isAll || maxSweeps <= 0) {
    if (isAll) {
      // Leitura on-chain direta: espera a rede refletir o resgate (saldo
      // menor que antes) e devolve o resto real, para o card continuar
      // aparecendo se sobrar qualquer valor.
      let left: number | null = null;
      for (let i = 0; i < 5; i++) {
        await sleep(i === 0 ? 1500 : 2000);
        left = await readOnchain(wallet, token);
        if (left !== null && (left <= dust || left < onchainBefore * 0.999)) break;
      }
      return { success: true, txSignature: first.txSignature, signatures, leftover: left ?? 0, onchainBefore };
    }
    return { success: true, txSignature: first.txSignature, signatures, leftover: -1, onchainBefore };
  }

  // Varredura: confere o resto e resgata de novo enquanto sobrar algo relevante.
  let leftover = 0;
  for (let sweep = 0; sweep <= maxSweeps; sweep++) {
    await sleep(sweep === 0 ? 3500 : 3000);
    const left = await readOnchain(wallet, token);
    if (left === null) continue;
    leftover = left;
    if (left <= dust) return { success: true, txSignature: first.txSignature, signatures, leftover: left, onchainBefore };
    if (sweep === maxSweeps) break;

    try {
      const again = await withdrawOnce(wallet, token, 'all', sign);
      if (again.success && again.txSignature) signatures.push(again.txSignature);
    } catch (e) {
      console.warn('[KaminoWithdraw] varredura do resto falhou:', (e as Error)?.message);
      break;
    }
  }

  const finalLeft = await readOnchain(wallet, token);
  if (finalLeft !== null) leftover = finalLeft;
  return { success: true, txSignature: first.txSignature, signatures, leftover, onchainBefore };
}

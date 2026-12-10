import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Connection, PublicKey, VersionedTransaction, Transaction } from '@solana/web3.js';
import { classicStaking } from '@/services/solana/classicStaking';
import { jitoStaking } from '@/services/solana/jitoStaking';
import {
  claimDelayedUnstake,
  getDelayedUnstakeStatus,
  listPendingDelayedUnstakes,
  startDelayedUnstake,
  type PendingDelayedUnstake,
} from '@/services/solana/stakePoolDelayedUnstake';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useUnifiedWallet } from '@/contexts/UnifiedWalletContext';
import { useSolanaSign } from '@/hooks/useSolanaSign';
import { subscribeToPortfolioUpdate } from '@/utils/portfolioEvents';
import { solToBrlNow } from '@/services/exchange/costBasis';
import { getSolanaRpcUrl } from '@/services/solana/rpc';
import { getStickyDate } from '@/utils/positionFirstSeen';

const RPC_URL = getSolanaRpcUrl();

const JITOSOL_MINT = 'J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn';
const BSOL_MINT = 'bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1';
const tokenActivityDateCache: Record<string, string | null> = {};

// EPS pequeno o suficiente para reconhecer resíduo de resgate parcial (ex: 0.081 jitoSOL)
// mas alto o suficiente para ignorar dust de 1e-9 que vem de cache do contexto.
const EPS = 1e-7;
const REAL_BALANCE_THRESHOLD = 1e-4; // saldos acima disso são "reais" e cancelam supressão pós-resgate

export type StakingType = 'classic' | 'premium';

interface StakingBalances {
  classicBalance: number;
  premiumBalance: number;
  classicSolEquivalent: number;
  premiumSolEquivalent: number;
  classicEarnings: number | null;
  premiumEarnings: number | null;
  classicPrincipalSol: number;
  premiumPrincipalSol: number;
  classicFirstDepositAt: string | null;
  premiumFirstDepositAt: string | null;
  /** Valor investido em BRL congelado na data dos aportes (null = usar câmbio ao vivo) */
  classicInvestedBrl: number | null;
  premiumInvestedBrl: number | null;
}

// Cache do último resultado BOM por carteira+tipo. Se a consulta falhar ou
// voltar vazia por um instante (rede/RLS/refresh concorrente), reutilizamos o
// último valor conhecido em vez de devolver null — era isso que fazia o card
// trocar de data e de rendimento ao alternar de aba.
type DepositInfo = { total: number | null; firstDepositAt: string | null; investedBrl: number | null };
const depositInfoCache: Record<string, DepositInfo> = {};

// Marcas de "resgatado agora" compartilhadas por carteira entre instâncias.
const sharedWithdrawFlags: Record<string, { classic?: number; premium?: number }> = {};
const getSharedWithdrawFlags = (wallet: string | null) => {
  const k = wallet || '';
  if (!sharedWithdrawFlags[k]) sharedWithdrawFlags[k] = {};
  return sharedWithdrawFlags[k];
};

// Supabase helpers for deposit tracking
const getStoredDepositInfo = async (
  walletAddress: string,
  type: StakingType,
): Promise<DepositInfo> => {
  const cacheKey = `${walletAddress}:${type}`;
  const cached = depositInfoCache[cacheKey];
  try {
    const { data, error } = await supabase
      .from('staking_deposits')
      .select('amount_sol, amount_brl, created_at')
      .eq('wallet_address', walletAddress)
      .eq('type', type)
      .order('created_at', { ascending: true });

    if (error) return cached ?? { total: null, firstDepositAt: null, investedBrl: null };
    if (!data || data.length === 0) {
      const empty: DepositInfo = { total: null, firstDepositAt: null, investedBrl: null };
      depositInfoCache[cacheKey] = empty;
      return empty;
    }
    const total = data.reduce((sum, row) => sum + Number(row.amount_sol), 0);
    const firstPositive = data.find((row) => Number(row.amount_sol) > 0);
    // Valor investido em reais CONGELADO: soma do que foi gravado na data de
    // cada aporte. Linhas antigas (sem amount_brl) não invalidam mais o total —
    // usamos a soma parcial e o card completa com a base congelada local.
    const investedBrlSum = data.reduce((sum, row: any) => sum + Number(row.amount_brl || 0), 0);
    const info: DepositInfo = {
      total: total > 0 ? total : null,
      firstDepositAt: firstPositive?.created_at ?? cached?.firstDepositAt ?? null,
      investedBrl: investedBrlSum > 0 ? investedBrlSum : null,
    };
    depositInfoCache[cacheKey] = info;
    return info;
  } catch {
    return cached ?? { total: null, firstDepositAt: null, investedBrl: null };
  }
};


const getStoredDeposit = async (walletAddress: string, type: StakingType): Promise<number | null> => {
  const info = await getStoredDepositInfo(walletAddress, type);
  return info.total;
};

const addStoredDeposit = async (
  walletAddress: string,
  type: StakingType,
  amount: number,
  exchangeRate: number
) => {
  // Congela o valor em reais no momento do aporte para o card não ficar
  // oscilando com o câmbio / preço do SOL.
  const amountBrl = await solToBrlNow(amount);
  await supabase.from('staking_deposits').insert({
    wallet_address: walletAddress,
    type,
    amount_sol: amount,
    exchange_rate: exchangeRate,
    amount_brl: amountBrl,
  });
};

const subtractStoredDeposit = async (walletAddress: string, type: StakingType, amount: number) => {
  // No resgate, tiramos a fatia PROPORCIONAL do valor investido histórico —
  // nunca reconvertendo pelo câmbio de hoje (isso distorceria o principal).
  const info = await getStoredDepositInfo(walletAddress, type);
  const totalSol = info.total ?? 0;
  const amountBrl =
    info.investedBrl !== null && totalSol > 0
      ? -Math.min(info.investedBrl, (amount / totalSol) * info.investedBrl)
      : null;
  await supabase.from('staking_deposits').insert({
    wallet_address: walletAddress,
    type,
    amount_sol: -amount,
    exchange_rate: 1,
    amount_brl: amountBrl,
  });
};


const getFirstTokenActivityDate = async (
  connection: Connection,
  walletAddress: string,
  mintAddress: string,
): Promise<string | null> => {
  const cacheKey = `${walletAddress}:${mintAddress}`;
  if (cacheKey in tokenActivityDateCache) return tokenActivityDateCache[cacheKey];

  try {
    const owner = new PublicKey(walletAddress);
    const mint = new PublicKey(mintAddress);
    const accounts = await connection.getParsedTokenAccountsByOwner(owner, { mint });
    const accountKeys = accounts.value.map((entry) => entry.pubkey);
    if (accountKeys.length === 0) {
      tokenActivityDateCache[cacheKey] = null;
      return null;
    }

    const signatureGroups = await Promise.all(
      accountKeys.map((pubkey) =>
        connection.getSignaturesForAddress(pubkey, { limit: 1000 }).catch(() => []),
      ),
    );
    const blockTimes = signatureGroups
      .flat()
      .map((signature) => signature.blockTime)
      .filter((blockTime): blockTime is number => typeof blockTime === 'number' && blockTime > 0);
    const oldest = blockTimes.length > 0 ? Math.min(...blockTimes) : null;
    const iso = oldest ? new Date(oldest * 1000).toISOString() : null;
    tokenActivityDateCache[cacheKey] = iso;
    return iso;
  } catch (error) {
    console.warn('[useSolanaStaking] failed to resolve first token activity date:', error);
    tokenActivityDateCache[cacheKey] = null;
    return null;
  }
};

export const useSolanaStaking = (
  walletAddress: string | null,
  signTransaction: ((tx: VersionedTransaction) => Promise<VersionedTransaction>) | null,
  signAndSendTransaction?: ((tx: VersionedTransaction) => Promise<string>) | null
) => {
  const { tokens } = useUnifiedWallet();
  const { signLegacyTx } = useSolanaSign();
  const [balances, setBalances] = useState<StakingBalances>({
    classicBalance: 0, premiumBalance: 0,
    classicSolEquivalent: 0, premiumSolEquivalent: 0,
    classicEarnings: null, premiumEarnings: null,
    classicPrincipalSol: 0, premiumPrincipalSol: 0,
    classicFirstDepositAt: null, premiumFirstDepositAt: null,
    classicInvestedBrl: null, premiumInvestedBrl: null,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isDepositing, setIsDepositing] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [pendingDelayed, setPendingDelayed] = useState<PendingDelayedUnstake[]>([]);
  // Track which type the user is actively withdrawing — only this type may be zeroed by a refresh
  const withdrawingTypeRef = useRef<StakingType | null>(null);
  // Suppress context/fallback balances briefly after a withdraw so stale token-list
  // values don't keep the position visible. TTL 60s; cleared on confirmed zero RPC reads.
  // Compartilhado entre todas as instâncias do hook (Home, Investir, Posições),
  // para que o card some em todas as telas ao mesmo tempo.
  const recentlyWithdrawnRef = useMemo(
    () => ({ current: getSharedWithdrawFlags(walletAddress) }),
    [walletAddress],
  );
  const RECENT_WITHDRAW_TTL_MS = 60_000;

  // Outra instância confirmou um resgate total: zera o card aqui também.
  useEffect(() => {
    if (!walletAddress) return;
    const onWithdrawn = (e: Event) => {
      const d = (e as CustomEvent<{ wallet: string; type: StakingType }>).detail;
      if (!d || d.wallet !== walletAddress) return;
      setBalances(p => ({
        ...p,
        ...(d.type === 'classic'
          ? { classicBalance: 0, classicSolEquivalent: 0, classicEarnings: null, classicPrincipalSol: 0, classicFirstDepositAt: null, classicInvestedBrl: null }
          : { premiumBalance: 0, premiumSolEquivalent: 0, premiumEarnings: null, premiumPrincipalSol: 0, premiumFirstDepositAt: null, premiumInvestedBrl: null }),
      }));
    };
    window.addEventListener('staking-withdrawn', onWithdrawn);
    return () => window.removeEventListener('staking-withdrawn', onWithdrawn);
  }, [walletAddress]);
  const isRecentlyWithdrawn = useCallback((type: StakingType) => {
    const ts = recentlyWithdrawnRef.current[type];
    if (!ts) return false;
    if (Date.now() - ts > RECENT_WITHDRAW_TTL_MS) {
      delete recentlyWithdrawnRef.current[type];
      return false;
    }
    return true;
  }, []);
  // Lock para não inserir compensações duplicadas de auto-heal.
  const healingRef = useRef<{ classic?: boolean; premium?: boolean }>({});
  const balancesRef = useRef<StakingBalances>(balances);
  balancesRef.current = balances;

  const { toast } = useToast();

  const connection = useMemo(() => new Connection(RPC_URL, 'confirmed'), []);

  const contextJitoBalance = useMemo(
    () => tokens.find(t => t.mint === JITOSOL_MINT)?.amount ?? 0,
    [tokens]
  );
  const contextBsolBalance = useMemo(
    () => tokens.find(t => t.mint === BSOL_MINT)?.amount ?? 0,
    [tokens]
  );

  const calculateEarnings = useCallback(async (solEquivalent: number, type: StakingType): Promise<number | null> => {
    if (!walletAddress || solEquivalent <= 0) return null;
    const deposited = await getStoredDeposit(walletAddress, type);
    if (deposited === null) return null;
    return solEquivalent - deposited;
  }, [walletAddress]);

  // Read on-chain balance for a single staking type. Resilient to transient zeros.
  const readType = useCallback(async (type: StakingType): Promise<{ tokenBalance: number; solEquivalent: number }> => {
    const service = type === 'classic' ? classicStaking : jitoStaking;
    const contextBalance = type === 'classic' ? contextBsolBalance : contextJitoBalance;
    const fallbackRate = type === 'classic' ? 1.02 : 1.03;

    const [rpc, rate] = await Promise.all([
      service.getBalance(connection, walletAddress!).catch(() => ({ tokenBalance: 0, solEquivalent: 0 })),
      service.getExchangeRate(connection).catch(() => fallbackRate),
    ]);

    // Se o RPC encontrar saldo real (resíduo de resgate parcial, por ex.), limpar a supressão
    // de "recém-resgatado" — o usuário precisa ver e poder resgatar esse residual.
    if (rpc.tokenBalance > REAL_BALANCE_THRESHOLD && isRecentlyWithdrawn(type)) {
      console.log(`[useSolanaStaking] real ${type} balance ${rpc.tokenBalance} detected on-chain → clearing recentlyWithdrawn flag`);
      delete recentlyWithdrawnRef.current[type];
    }

    // After a recent withdraw, ignore the (stale) cached context balance and trust on-chain.
    const tokenBalance = isRecentlyWithdrawn(type)
      ? rpc.tokenBalance
      : Math.max(contextBalance, rpc.tokenBalance);
    return { tokenBalance, solEquivalent: tokenBalance * rate };
  }, [connection, contextBsolBalance, contextJitoBalance, walletAddress, isRecentlyWithdrawn]);

  // Refresh a single type with anti-transient-zero protection.
  const refreshType = useCallback(async (type: StakingType) => {
    if (!walletAddress) return;

    const prev = balancesRef.current;
    const prevToken = type === 'classic' ? prev.classicBalance : prev.premiumBalance;
    const prevSol = type === 'classic' ? prev.classicSolEquivalent : prev.premiumSolEquivalent;

    let read = await readType(type);

    // Anti transient-zero: if we had balance and now read 0, retry once after 2s.
    // Skip protection when this type was recently withdrawn — zero is the desired state.
    if (read.tokenBalance < EPS && prevToken > EPS && withdrawingTypeRef.current !== type && !isRecentlyWithdrawn(type)) {
      console.warn(`[useSolanaStaking] transient zero detected for ${type}, retrying in 2s`);
      await new Promise(r => setTimeout(r, 2000));
      read = await readType(type);
    }

    // If still zero but DB says we have a position AND user did NOT withdraw this type keep last known.
    if (read.tokenBalance < EPS && prevToken > EPS && withdrawingTypeRef.current !== type && !isRecentlyWithdrawn(type)) {
      const dbDeposit = await getStoredDeposit(walletAddress, type);
      if (dbDeposit && dbDeposit > EPS) {
        console.warn(`[useSolanaStaking] keeping last known ${type} balance — DB has ${dbDeposit} but on-chain returned 0`);
        return; // do NOT update — preserve previous state
      }
    }

    // Confirmed zero on-chain clear the recently-withdrawn suppression flag.
    if (read.tokenBalance < EPS && isRecentlyWithdrawn(type)) {
      delete recentlyWithdrawnRef.current[type];
    }

    // Auto-heal ghost positions: on-chain confirmed 0 but DB still has residual
    // principal (from prior withdraw rounding). Insert a compensating negative
    // entry so getStoredDeposit returns 0 and the UI stops showing a phantom.
    //
    // SEGURANÇA: só executa quando temos CERTEZA de que a posição foi zerada —
    // ou seja, logo após um resgate (recentlyWithdrawn) ou quando já tínhamos
    // saldo em memória e ele foi a zero. Um RPC que retorna 0 transitoriamente
    // no primeiro carregamento NÃO pode apagar o principal do usuário.
    const zeroIsTrustworthy =
      isRecentlyWithdrawn(type) || prevToken > EPS;
    if (
      read.tokenBalance < EPS &&
      withdrawingTypeRef.current !== type &&
      zeroIsTrustworthy &&
      !healingRef.current[type]
    ) {
      healingRef.current[type] = true;
      try {
        // Segunda leitura de confirmação — evita apagar principal por RPC instável.
        const confirm = await readType(type);
        const dbResidual = await getStoredDeposit(walletAddress, type);
        if (confirm.tokenBalance < EPS && dbResidual && dbResidual > EPS) {
          console.warn(`[useSolanaStaking] auto-healing ghost ${type} position: zeroing DB residual of ${dbResidual} SOL`);
          await subtractStoredDeposit(walletAddress, type, dbResidual);
        }
      } catch (e) {
        console.error('[useSolanaStaking] failed to auto-heal residual:', e);
      } finally {
        healingRef.current[type] = false;
      }
    }


    // Principal do DB = valor exato que o usuário pediu para investir (sem
    // sofrer slippage/spread do swap SOLLST). É o que exibimos como "valor
    // investido". Usamos o max(dbPrincipal, on-chain SOL equivalent) para
    // nunca mostrar principal menor que o pedido, e o yield é medido em
    // cima do principal, floored em 0 no início.
    const dbInfo = await getStoredDepositInfo(walletAddress, type);
    const mintAddress = type === 'classic' ? BSOL_MINT : JITOSOL_MINT;
    const onchainFirstSeenAt = (dbInfo.firstDepositAt || read.tokenBalance <= EPS)
      ? null
      : await getFirstTokenActivityDate(connection, walletAddress, mintAddress);
    const prevFirstDepositAt =
      type === 'classic' ? prev.classicFirstDepositAt : prev.premiumFirstDepositAt;
    // Data grudenta: uma vez resolvida (banco ou on-chain), não volta atrás nem
    // troca de fonte entre um refresh e outro.
    const firstDepositAt =
      getStickyDate(walletAddress, `staking:${type}`, dbInfo.firstDepositAt || onchainFirstSeenAt) ||
      prevFirstDepositAt;
    const dbPrincipal = dbInfo.total || 0;
    const displaySolEquivalent = Math.max(dbPrincipal, read.solEquivalent);
    const earnings = dbPrincipal > 0 ? Math.max(0, read.solEquivalent - dbPrincipal) : null;


    setBalances(p => ({
      ...p,
      ...(type === 'classic'
        ? {
            classicBalance: read.tokenBalance,
            classicSolEquivalent: displaySolEquivalent,
            classicEarnings: earnings,
            classicPrincipalSol: dbPrincipal,
            classicFirstDepositAt: firstDepositAt,
            classicInvestedBrl: dbInfo.investedBrl,
          }
        : {
            premiumBalance: read.tokenBalance,
            premiumSolEquivalent: displaySolEquivalent,
            premiumEarnings: earnings,
            premiumPrincipalSol: dbPrincipal,
            premiumFirstDepositAt: firstDepositAt,
            premiumInvestedBrl: dbInfo.investedBrl,
          }),
    }));

    console.log(`[useSolanaStaking] refresh ${type}`, {
      tokenBalance: read.tokenBalance,
      onchainSolEquivalent: read.solEquivalent,
      dbPrincipal,
      displaySolEquivalent,
      prevToken,
      prevSol,
    });
  }, [walletAddress, readType, calculateEarnings, connection]);

  const refreshBalances = useCallback(async () => {
    if (!walletAddress) return;
    setIsLoading(true);
    const safetyTimer = setTimeout(() => setIsLoading(false), 8000);
    try {
      await Promise.all([refreshType('classic'), refreshType('premium')]);
    } catch (e) {
      console.error('Error loading staking balances:', e);
    } finally {
      clearTimeout(safetyTimer);
      setIsLoading(false);
    }
  }, [walletAddress, refreshType]);

  useEffect(() => {
    refreshBalances();
  }, [refreshBalances]);

  // Auto-refresh whenever any operation in the app dispatches portfolio-updated
  // (Whaile swaps/staking/liquidity/RWA/lending, manual screens, etc).
  useEffect(() => {
    if (!walletAddress) return;
    return subscribeToPortfolioUpdate(() => { void refreshBalances(); });
  }, [walletAddress, refreshBalances]);

  // When the wallet token list updates and reveals an LST balance, force a refresh
  // so we never miss displaying the position because the first refresh ran before
  // tokens were hydrated. Also clear any stale "recently withdrawn" suppression flag
  // when the on-chain context confirms a real residual balance — otherwise a partial
  // withdraw leaves the user unable to see/redeem the leftover (e.g. 0.081 jitoSOL).
  useEffect(() => {
    if (!walletAddress) return;
    let shouldRefresh = false;
    if (contextJitoBalance > REAL_BALANCE_THRESHOLD && recentlyWithdrawnRef.current.premium) {
      console.log('[useSolanaStaking] context jitoSOL > threshold while suppression active — clearing premium flag');
      delete recentlyWithdrawnRef.current.premium;
      shouldRefresh = true;
    }
    if (contextBsolBalance > REAL_BALANCE_THRESHOLD && recentlyWithdrawnRef.current.classic) {
      console.log('[useSolanaStaking] context bSOL > threshold while suppression active — clearing classic flag');
      delete recentlyWithdrawnRef.current.classic;
      shouldRefresh = true;
    }
    if (shouldRefresh || contextJitoBalance > EPS || contextBsolBalance > EPS) {
      refreshBalances();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextJitoBalance, contextBsolBalance, walletAddress]);

  const deposit = useCallback(async (type: StakingType, amount: number) => {
    if (!walletAddress || !signTransaction) {
      toast({ variant: 'destructive', title: 'Carteira não conectada', description: 'Conecte sua carteira para depositar.' });
      return;
    }
    if (amount <= 0) {
      toast({ variant: 'destructive', title: 'Valor inválido', description: 'Digite um valor válido para depositar.' });
      return;
    }

    setIsDepositing(true);
    try {
      const service = type === 'classic' ? classicStaking : jitoStaking;
      const exchangeRate = await service.getExchangeRate(connection);
      const txId = await service.deposit(connection, signTransaction, walletAddress, amount);
      await addStoredDeposit(walletAddress, type, amount, exchangeRate);
      toast({ title: 'Depósito realizado!', description: `${amount} SOL depositados com sucesso.` });
      // Only refresh the type that changed
      await refreshType(type);
      // Deferred refreshes to capture on-chain propagation
      setTimeout(() => refreshType(type), 4000);
      setTimeout(() => refreshType(type), 10000);
      return txId;
    } catch (error: any) {
      console.error('Deposit error:', error);
      toast({
        variant: 'destructive',
        title: 'Erro ao depositar',
        description: error?.message || 'Não foi possível processar seu depósito.'
      });
      throw error;
    } finally {
      setIsDepositing(false);
    }
  }, [walletAddress, signTransaction, toast, refreshType, connection]);

  const refreshPendingDelayed = useCallback(() => {
    if (!walletAddress) {
      setPendingDelayed([]);
      return;
    }
    setPendingDelayed(listPendingDelayedUnstakes(walletAddress));
  }, [walletAddress]);

  useEffect(() => {
    refreshPendingDelayed();
  }, [refreshPendingDelayed]);

  const withdrawDelayed = useCallback(async (type: StakingType, poolTokenAmount: number) => {
    if (!walletAddress) {
      toast({ variant: 'destructive', title: 'Carteira não conectada', description: 'Conecte sua carteira para resgatar.' });
      return;
    }
    if (!(poolTokenAmount > 0)) {
      toast({ variant: 'destructive', title: 'Valor inválido', description: 'Informe a quantidade de tokens para o unstake com espera.' });
      return;
    }
    setIsWithdrawing(true);
    try {
      const result = await startDelayedUnstake({
        connection,
        product: type,
        wallet: walletAddress,
        poolTokenAmount,
        signLegacy: (tx: Transaction) => signLegacyTx(tx, walletAddress),
      });
      refreshPendingDelayed();
      toast({
        title: 'Unstake com espera iniciado',
        description: 'A stake foi desativada. O SOL fica disponível após o cooldown (~1–2 épocas). Não é swap Jupiter.',
      });
      window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'staking-delayed-unstake' } }));
      await refreshType(type);
      return result.signature;
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erro no unstake com espera',
        description: error?.message || 'Não foi possível iniciar o unstake com espera.',
      });
      throw error;
    } finally {
      setIsWithdrawing(false);
    }
  }, [walletAddress, connection, signLegacyTx, toast, refreshPendingDelayed, refreshType]);

  const claimPendingDelayed = useCallback(async (pending: PendingDelayedUnstake) => {
    if (!walletAddress) return;
    setIsWithdrawing(true);
    try {
      const status = await getDelayedUnstakeStatus(connection, pending);
      if (!status.ready) {
        toast({
          variant: 'destructive',
          title: 'Ainda em espera',
          description: `Estado atual: ${status.state}. Tente de novo depois do fim da época.`,
        });
        return;
      }
      const sig = await claimDelayedUnstake({
        connection,
        pending,
        signLegacy: (tx: Transaction) => signLegacyTx(tx, walletAddress),
      });
      refreshPendingDelayed();
      toast({ title: 'SOL resgatado', description: 'Unstake com espera concluído.' });
      window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'staking-delayed-claim' } }));
      return sig;
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao sacar SOL',
        description: error?.message || 'Não foi possível sacar a stake.',
      });
      throw error;
    } finally {
      setIsWithdrawing(false);
    }
  }, [walletAddress, connection, signLegacyTx, toast, refreshPendingDelayed]);

  const withdraw = useCallback(async (type: StakingType, amount: number, tokenAmount?: number, forceMax?: boolean) => {
    if (!walletAddress || !signTransaction) {
      toast({ variant: 'destructive', title: 'Carteira não conectada', description: 'Conecte sua carteira para resgatar.' });
      return;
    }
    if (!forceMax && amount <= 0 && (!tokenAmount || tokenAmount <= 0)) {
      toast({ variant: 'destructive', title: 'Valor inválido', description: 'Digite um valor válido para resgatar.' });
      return;
    }

    setIsWithdrawing(true);
    withdrawingTypeRef.current = type;
    // Mark as recently withdrawn IMMEDIATELY so context-balance fallbacks don't keep
    // the position visible. Optimistically zero the displayed balance.
    recentlyWithdrawnRef.current[type] = Date.now();
    setBalances(p => ({
      ...p,
      ...(type === 'classic'
        ? { classicBalance: 0, classicSolEquivalent: 0, classicEarnings: null, classicPrincipalSol: 0, classicFirstDepositAt: null, classicInvestedBrl: null }
        : { premiumBalance: 0, premiumSolEquivalent: 0, premiumEarnings: null, premiumPrincipalSol: 0, premiumFirstDepositAt: null, premiumInvestedBrl: null }),
    }));
    try {
      const service = type === 'classic' ? classicStaking : jitoStaking;
      const txId = await service.withdraw(
        connection,
        signTransaction,
        walletAddress,
        amount,
        signAndSendTransaction || undefined,
        tokenAmount,
        false,
        forceMax === true
      );
      await subtractStoredDeposit(walletAddress, type, amount);
      // Resgate confirmado: descarta a base guardada e avisa as outras telas.
      delete depositInfoCache[`${walletAddress}:${type}`];
      if (forceMax) {
        window.dispatchEvent(new CustomEvent('staking-withdrawn', { detail: { wallet: walletAddress, type } }));
      }
      window.dispatchEvent(new CustomEvent('positions-updated', { detail: { source: 'staking-withdraw' } }));
      window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { timestamp: Date.now(), source: 'staking-withdraw' } }));
      toast({ title: 'Resgate realizado!', description: forceMax ? 'Posição resgatada por completo.' : `${amount} SOL resgatados com sucesso.` });
      // Only refresh the type that was withdrawn
      await refreshType(type);
      // Deferred reconciliation — confirm propagation. Clear withdrawing flag after the last one.
      setTimeout(() => refreshType(type), 4000);
      setTimeout(async () => {
        await refreshType(type);
        if (withdrawingTypeRef.current === type) withdrawingTypeRef.current = null;
      }, 10000);
      return txId;
    } catch (error: any) {
      console.error('Withdraw error:', error);
      withdrawingTypeRef.current = null;
      // Withdraw failed — clear the suppression so the user sees their actual balance again.
      delete recentlyWithdrawnRef.current[type];
      // Force a refresh to restore the real balance display.
      void refreshType(type);
      toast({
        variant: 'destructive',
        title: 'Erro ao resgatar',
        description: error?.message || 'Não foi possível processar seu resgate.'
      });
      throw error;
    } finally {
      setIsWithdrawing(false);
    }
  }, [walletAddress, signTransaction, signAndSendTransaction, toast, refreshType, connection]);

  // Optimistic fallback: if refreshType failed/never ran but the wallet's token list
  // shows an LST balance, derive premium/classic balances directly. Suppressed during
  // the post-withdraw window so the position truly disappears from the UI.
  const FALLBACK_JITO_RATE = 1.27;
  const FALLBACK_BSOL_RATE = 1.02;

  const premiumWithdrawn = isRecentlyWithdrawn('premium');
  const classicWithdrawn = isRecentlyWithdrawn('classic');

  const premiumBalance =
    balances.premiumBalance > EPS
      ? balances.premiumBalance
      : premiumWithdrawn ? 0 : contextJitoBalance;
  const premiumSolEquivalent =
    balances.premiumSolEquivalent > EPS
      ? balances.premiumSolEquivalent
      : premiumWithdrawn ? 0 : Math.max(
          balances.premiumPrincipalSol,
          contextJitoBalance * FALLBACK_JITO_RATE,
        );
  const classicBalance =
    balances.classicBalance > EPS
      ? balances.classicBalance
      : classicWithdrawn ? 0 : contextBsolBalance;
  const classicSolEquivalent =
    balances.classicSolEquivalent > EPS
      ? balances.classicSolEquivalent
      : classicWithdrawn ? 0 : Math.max(
          balances.classicPrincipalSol,
          contextBsolBalance * FALLBACK_BSOL_RATE,
        );

  return {
    ...balances,
    classicBalance,
    classicSolEquivalent,
    premiumBalance,
    premiumSolEquivalent,
    isLoading,
    isDepositing,
    isWithdrawing,
    deposit,
    withdraw,
    withdrawDelayed,
    claimPendingDelayed,
    pendingDelayed,
    refreshPendingDelayed,
    refreshBalances,
    refreshType,
  };
};

import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { usePrivy, useWallets, useConnectWallet } from '@privy-io/react-auth';
import { Connection, PublicKey, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import { TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';
import { signLegacyTransaction } from '@/services/solana/signTransaction';
import { resolveToken, resolveTokenAsync, loadJupiterTokenList, subscribeTokenCache } from '@/services/solana/jupiterTokenCache';
import { getSolanaConnection, getSolanaRpcHttpHeaders, getSolanaRpcUrl } from '@/services/solana/rpc';
import { withTimeout } from '@/utils/asyncTimeout';
import {
  parseScaledUiMultiplier,
  resolveScaledDisplayAmount,
  rpcUiAlreadyScaled,
} from '@/services/solana/scaledUiAmount';

type WalletType = 'whaile' | 'external' | null;

const FALLBACK_RPC_URL = getSolanaRpcUrl();
const TOKEN_PROGRAM_IDS = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID] as const;

interface TokenInfo {
  mint: string;
  amount: number;
  decimals: number;
  symbol?: string;
}

interface UnifiedWalletContextType {
  refreshKey: number;
  isAuthenticated: boolean;
  walletAddress: string | null;
  solBalance: number;
  tokens: TokenInfo[];
  isLocked: boolean;
  login: () => void;
  connectExternalWallet: () => void;
  logout: () => Promise<void>;
  lock: () => void;
  unlock: () => void;
  isLoadingBalance: boolean;
  refreshBalance: () => Promise<{ solBalance: number; tokens: TokenInfo[] } | null>;
  walletType: WalletType;
  address: string | null;
  signer: any | null;
  signTransaction: (tx: Transaction) => Promise<Transaction>;
  isConnected: boolean;
  isLoading: boolean;
  chainId: number | null;
  switchWalletType: (type: WalletType) => Promise<void>;
  disconnectWallet: () => void;
  lockAllWallets: () => void;
  unlockWallet: () => void;
  isWalletLocked: boolean;
  externalAccount: string | null;
  isExternalConnected: boolean;
  externalWalletClientType: string | null;
  privyAddress: string | null;
  isPrivyConnected: boolean;
  isWalletReady: boolean;
  isBalanceReady: boolean;

}

const UnifiedWalletContext = createContext<UnifiedWalletContextType | undefined>(undefined);

const RPC_URL = getSolanaRpcUrl();
const BALANCE_RPC_URLS = Array.from(new Set([RPC_URL, FALLBACK_RPC_URL].filter(Boolean)));

const parseRawTokenAmount = (rawAmount: string, decimals: number): number => {
  const normalized = rawAmount.replace(/^0+/, '') || '0';
  if (normalized === '0') return 0;
  if (decimals <= 0) return Number(normalized);

  const padded = normalized.padStart(decimals + 1, '0');
  const whole = padded.slice(0, -decimals) || '0';
  const fraction = padded.slice(-decimals).replace(/0+$/, '');
  return Number(fraction ? `${whole}.${fraction}` : whole);
};

const parseRpcUiAmount = (tokenAmount: any): number => {
  if (typeof tokenAmount?.uiAmountString === 'string' && tokenAmount.uiAmountString.trim() !== '') {
    const parsed = parseFloat(tokenAmount.uiAmountString);
    if (Number.isFinite(parsed)) return parsed;
  }
  if (typeof tokenAmount?.uiAmount === 'number' && Number.isFinite(tokenAmount.uiAmount)) {
    return tokenAmount.uiAmount;
  }
  return NaN;
};

const parseTokenBalance = (
  tokenAmount: any,
  trustedDecimals?: number,
): { amount: number; decimals: number; rawAtoms: number; needsMintScale: boolean } => {
  const rpcDecimals = Number(tokenAmount?.decimals ?? NaN);
  const decimals = Number.isFinite(trustedDecimals) ? trustedDecimals! : Number.isFinite(rpcDecimals) ? rpcDecimals : 9;

  const rawAmountStr = typeof tokenAmount?.amount === 'string'
    ? tokenAmount.amount
    : tokenAmount?.amount != null
      ? String(tokenAmount.amount)
      : '';
  const rawAtoms = rawAmountStr ? Number(rawAmountStr) : NaN;
  const unscaled = Number.isFinite(rawAtoms) ? parseRawTokenAmount(rawAmountStr, decimals) : NaN;
  const rpcUi = parseRpcUiAmount(tokenAmount);

  // Token-2022 ScaledUiAmount (ex.: SNDKx 8x, NFLXx 10x, CRWDx 4x, SpaceX PreStocks 5x):
  // se a RPC já devolveu uiAmount escalado, usa e NÃO escala de novo.
  if (Number.isFinite(unscaled) && Number.isFinite(rpcUi) && rpcUiAlreadyScaled(rawAtoms, decimals, rpcUi)) {
    return { amount: rpcUi, decimals, rawAtoms, needsMintScale: false };
  }

  if (Number.isFinite(unscaled) && Number.isFinite(rawAtoms) && rawAtoms > 0) {
    // RPC sem ui escalado (ou ausente): tenta ler o multiplicador do mint depois.
    return { amount: Number.isFinite(rpcUi) ? rpcUi : unscaled, decimals, rawAtoms, needsMintScale: true };
  }

  if (Number.isFinite(rpcUi)) {
    return { amount: rpcUi, decimals, rawAtoms: Number.isFinite(rawAtoms) ? rawAtoms : 0, needsMintScale: false };
  }

  return { amount: 0, decimals, rawAtoms: 0, needsMintScale: false };
};

/**
 * Cache local dos últimos saldos lidos, por carteira. Serve só para a tela
 * abrir na hora com o último valor conhecido enquanto a leitura real acontece
 * em segundo plano — o valor exibido é substituído assim que a rede responde.
 */
const BALANCE_CACHE_PREFIX = 'whaile.balanceCache.';

const readBalanceCache = (address: string): { solBalance: number; tokens: TokenInfo[] } | null => {
  try {
    const raw = localStorage.getItem(BALANCE_CACHE_PREFIX + address);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.solBalance !== 'number' || !Array.isArray(parsed?.tokens)) return null;
    return { solBalance: parsed.solBalance, tokens: parsed.tokens as TokenInfo[] };
  } catch {
    return null;
  }
};

const writeBalanceCache = (address: string, solBalance: number, tokens: TokenInfo[]) => {
  try {
    localStorage.setItem(BALANCE_CACHE_PREFIX + address, JSON.stringify({ solBalance, tokens }));
  } catch { /* noop */ }
};

const fetchBalancesFromRpc = async (rpcUrl: string, walletAddress: string) => {
  // Prefer the authenticated singleton; only build an ad-hoc connection when
  // probing a distinct fallback URL (local override / failover).
  const connection =
    rpcUrl === getSolanaRpcUrl()
      ? getSolanaConnection()
      : new Connection(rpcUrl, {
          commitment: 'confirmed',
          httpHeaders: getSolanaRpcHttpHeaders(),
        });
  const pubkey = new PublicKey(walletAddress);
  const [balanceResult, accountResults] = await Promise.all([
    Promise.allSettled([withTimeout(connection.getBalance(pubkey), 10_000, 'Saldo SOL')]),
    Promise.allSettled(TOKEN_PROGRAM_IDS.map((programId) =>
      withTimeout(connection.getParsedTokenAccountsByOwner(pubkey, { programId }), 10_000, 'Saldos de tokens')
    )),
  ]);

  const solResult = balanceResult[0];
  const lamports = solResult?.status === 'fulfilled' ? solResult.value : 0;
  const accountGroups = accountResults
    .filter((result): result is PromiseFulfilledResult<Awaited<ReturnType<typeof connection.getParsedTokenAccountsByOwner>>> => result.status === 'fulfilled')
    .map((result) => result.value);

  // Leitura parcial não pode virar saldo zerado: falha inteira preserva o
  // último saldo válido (estado e cache).
  if (solResult?.status === 'rejected' || accountGroups.length !== accountResults.length) {
    throw new Error('RPC não respondeu à leitura de saldos.');
  }

  const tokenMap = new Map<string, TokenInfo>();
  const pendingScale: Array<{ mint: string; rawAtoms: number; decimals: number; rpcUi: number }> = [];
  const parsedAccounts = accountGroups.flatMap((group) =>
    group.value
      .map(({ account }) => (account.data as any)?.parsed?.info)
      .filter((info): info is { mint: string; tokenAmount: any } => Boolean(info?.mint))
  );

  for (const parsedInfo of parsedAccounts) {
      const mint = parsedInfo.mint;
      // A resposta parsed do próprio token account já traz os decimals do mint.
      // Evita uma chamada RPC adicional por moeda, que antes podia prender a
      // carteira inteira quando apenas uma dessas chamadas não respondia.
      const knownToken = SOLANA_KNOWN_TOKENS.find(t => t.address === mint);
      const cached = resolveToken(mint);
      const rpcDecimals = Number(parsedInfo?.tokenAmount?.decimals ?? 9);
      const trustedDecimals = knownToken?.decimals ??
        (cached.name !== 'Unknown Token' && Number.isFinite(cached.decimals) ? cached.decimals : rpcDecimals);
      const { amount, decimals, rawAtoms, needsMintScale } = parseTokenBalance(parsedInfo?.tokenAmount, trustedDecimals);
      if (!Number.isFinite(amount) || amount <= 0) continue;

      if (needsMintScale && Number.isFinite(rawAtoms) && rawAtoms > 0) {
        pendingScale.push({ mint, rawAtoms, decimals, rpcUi: amount });
      }

      const existing = tokenMap.get(mint);

      tokenMap.set(mint, {
        mint,
        amount: (existing?.amount ?? 0) + amount,
        decimals: knownToken?.decimals ?? cached.decimals ?? decimals,
        symbol: knownToken?.symbol ?? (cached.symbol.includes('...') ? existing?.symbol : cached.symbol),
      });
  }

  // Fallback: quando a RPC não escalou o uiAmount, lê ScaledUiAmount do mint
  // (uma vez) e aplica o multiplicador. Nunca reescala o que já veio escalado.
  if (pendingScale.length > 0) {
    const uniqueMints = [...new Set(pendingScale.map((item) => item.mint))];
    try {
      const mintKeys = uniqueMints.map((mint) => new PublicKey(mint));
      const mintInfos = await withTimeout(
        connection.getMultipleAccountsInfo(mintKeys),
        10_000,
        'Multiplicadores ScaledUiAmount',
      );
      const multipliers = new Map<string, number>();
      uniqueMints.forEach((mint, index) => {
        const data = mintInfos[index]?.data;
        const multiplier = parseScaledUiMultiplier(data instanceof Uint8Array ? data : data ? new Uint8Array(data) : null);
        if (multiplier && multiplier > 0 && multiplier !== 1) multipliers.set(mint, multiplier);
      });

      if (multipliers.size > 0) {
        // Recomputa por mint a partir do bruto + multiplicador (evita somar escala em cima de soma parcial).
        const byMint = new Map<string, { rawAtoms: number; decimals: number; rpcUi: number }>();
        for (const item of pendingScale) {
          const prev = byMint.get(item.mint);
          byMint.set(item.mint, {
            rawAtoms: (prev?.rawAtoms ?? 0) + item.rawAtoms,
            decimals: item.decimals,
            rpcUi: (prev?.rpcUi ?? 0) + item.rpcUi,
          });
        }
        for (const [mint, info] of byMint) {
          const multiplier = multipliers.get(mint);
          if (!multiplier) continue;
          const existing = tokenMap.get(mint);
          if (!existing) continue;
          const scaled = resolveScaledDisplayAmount({
            rawAmount: info.rawAtoms,
            decimals: info.decimals,
            rpcUiAmount: info.rpcUi,
            mintMultiplier: multiplier,
          });
          if (Number.isFinite(scaled) && scaled > 0) {
            tokenMap.set(mint, { ...existing, amount: scaled });
          }
        }
      }
    } catch {
      // Sem mint/multiplicador: mantém o valor da RPC (já gravado no tokenMap).
    }
  }

  return {
    rpcUrl,
    solBalance: lamports / LAMPORTS_PER_SOL,
    tokenMap,
  };
};

const isSolanaAddress = (address?: string | null): address is string => {
  return Boolean(address && !address.startsWith('0x') && address.length >= 32);
};

const getSolanaWalletAddress = (wallet: any): string | null => {
  return isSolanaAddress(wallet?.address) ? wallet.address : null;
};

const getInjectedSolanaAddress = (): string | null => {
  if (typeof window === 'undefined') return null;

  const win = window as any;
  const candidates = [
    win.solana,
    win.phantom?.solana,
    win.solflare,
    win.backpack?.solana,
    win.binanceWallet?.solana,
  ];

  for (const provider of candidates) {
    if (!provider) continue;
    const publicKey = provider.publicKey;
    const address = typeof publicKey === 'string'
      ? publicKey
      : publicKey?.toBase58?.() ?? publicKey?.toString?.();

    if ((provider.isConnected || address) && isSolanaAddress(address)) {
      return address;
    }
  }

  return null;
};

const isPrivySolanaWallet = (wallet: any): boolean => {
  return Boolean(getSolanaWalletAddress(wallet) && wallet?.walletClientType === 'privy');
};

const isExternalSolanaWallet = (wallet: any): boolean => {
  return Boolean(getSolanaWalletAddress(wallet) && wallet?.walletClientType !== 'privy');
};

// This is the real provider that uses Privy hooks — must be rendered inside PrivyProvider
export const UnifiedWalletProviderInner: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { authenticated, login: privyLogin, logout: privyLogout, user, ready } = usePrivy();
  const { wallets } = useWallets();

  const [isLocked, setIsLocked] = useState(false);
  const [solBalance, setSolBalance] = useState(0);
  const [tokens, setTokens] = useState<TokenInfo[]>([]);
  const [isLoadingBalance, setIsLoadingBalance] = useState(false);
  // Controle de falhas seguidas na leitura de saldos (evita tela girando).
  const balanceFailures = useRef(0);
  const [lastFetchedBalanceAddress, setLastFetchedBalanceAddress] = useState<string | null>(null);
  const lastFetchedBalanceAddressRef = useRef<string | null>(null);
  useEffect(() => { lastFetchedBalanceAddressRef.current = lastFetchedBalanceAddress; }, [lastFetchedBalanceAddress]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [privyAddress, setPrivyAddress] = useState<string | null>(null);
  const [externalAddress, setExternalAddress] = useState<string | null>(null);
  const [externalWalletClientType, setExternalWalletClientType] = useState<string | null>(null);
  // Preferência de carteira ativa: quando o usuário conecta uma carteira externa,
  // ela passa a ser a única ativa (a Whaile Wallet fica desconectada da sessão).
  const [preferExternal, setPreferExternal] = useState<boolean>(() => {
    try { return localStorage.getItem('whaile.walletPreference') === 'external'; } catch { return false; }
  });
  const applyPreference = useCallback((pref: 'external' | 'whaile') => {
    try {
      if (pref === 'external') localStorage.setItem('whaile.walletPreference', 'external');
      else localStorage.removeItem('whaile.walletPreference');
    } catch { /* noop */ }
    setPreferExternal(pref === 'external');
  }, []);
  const { connectWallet: privyConnectWallet } = useConnectWallet({
    onSuccess: ({ wallet }) => {
      const addr = getSolanaWalletAddress(wallet);
      if (!addr || !isExternalSolanaWallet(wallet)) return;

      const clientType = (wallet as any)?.walletClientType ?? null;
      console.log('[UnifiedWallet] External wallet connected:', {
        walletClientType: clientType,
        address: addr.slice(0, 8),
      });
      setExternalAddress(addr);
      setExternalWalletClientType(clientType);
      applyPreference('external');
      setIsLocked(false);
    },
    onError: (error) => {
      console.error('[UnifiedWallet] External wallet connection failed:', error);
    },
  });


  // Reactive wallet address resolution
  // Re-runs whenever Privy populates wallets[] or user.linkedAccounts — no timeout window.
  useEffect(() => {
    if (!ready) return;

    let foundPrivy: string | null = null;
    let foundExternal: string | null = null;
    let foundExternalClientType: string | null = null;

    if (wallets && wallets.length > 0) {
      for (const wallet of wallets) {
        const addr = getSolanaWalletAddress(wallet);
        if (!addr) continue;
        if (isPrivySolanaWallet(wallet)) {
          // Privy embedded só é válida se o usuário estiver autenticado
          if (authenticated) foundPrivy = addr;
        } else if (isExternalSolanaWallet(wallet)) {
          foundExternal = addr;
          foundExternalClientType = (wallet as any)?.walletClientType ?? foundExternalClientType;
        }
      }
    }

    if (!foundExternal) {
      foundExternal = getInjectedSolanaAddress();
    }


    // Fallback: check linkedAccounts for Privy address (só se autenticado)
    if (authenticated && !foundPrivy && user?.linkedAccounts) {
      const solanaAccount = user.linkedAccounts.find(
        (account: any) => isSolanaAddress(account?.address) && (account.type === 'solana_wallet' || account.chainType === 'solana')
      ) as any;
      if (isSolanaAddress(solanaAccount?.address)) {
        foundPrivy = solanaAccount.address;
      }
    }

    console.log('[UnifiedWallet] State:', {
      ready,
      authenticated,
      walletsCount: wallets?.length ?? 0,
      linkedCount: user?.linkedAccounts?.length ?? 0,
      resolvedPrivy: foundPrivy?.slice(0, 8) ?? null,
      resolvedExternal: foundExternal?.slice(0, 8) ?? null,
    });

    setPrivyAddress(foundPrivy);
    setExternalAddress(prev => foundExternal ?? prev);
    if (foundExternalClientType) setExternalWalletClientType(foundExternalClientType);
    else if (!foundExternal) setExternalWalletClientType(null);

  }, [authenticated, ready, wallets, user]);


  // Derive active address based on mutual exclusion policy.
  // Se o usuário conectou uma carteira externa, ela vira a única ativa
  // (a Whaile Wallet é ignorada até ele voltar por "Whaile Wallet").
  const effectivePrivyAddress = preferExternal && externalAddress ? null : privyAddress;
  const activeAddress = effectivePrivyAddress ?? externalAddress ?? null;
  const activeWalletType: WalletType = effectivePrivyAddress ? 'whaile' : externalAddress ? 'external' : null;
  const isExternalConnected = Boolean(externalAddress && !effectivePrivyAddress);

  // Robust signability check
  const walletCanSign = React.useMemo(() => {
    if (!ready || !activeAddress) return false;
    // Privy embedded requer autenticação
    if (activeWalletType === 'whaile' && !authenticated) return false;

    // External wallets expose window.solana once the extension is connected.
    if (activeWalletType === 'external') {
      const ext = (typeof window !== 'undefined' ? (window as any).solana : null);
      if (ext?.signTransaction) return true;
    }

    const matching = (wallets ?? []).filter((w: any) => {
      const addr = w?.address ?? w?.accounts?.[0]?.address;
      return addr === activeAddress;
    });

    for (const w of matching as any[]) {
      if (typeof w?.provider?.signTransaction === 'function') return true;
      if (typeof w?.signTransaction === 'function') return true;
      if (typeof w?.getProvider === 'function') return true;
      if (w?.walletClientType === 'privy') return true;
    }

    if (activeWalletType === 'whaile' && effectivePrivyAddress) return true;

    return false;
  }, [ready, authenticated, activeAddress, activeWalletType, wallets, effectivePrivyAddress]);


  // Load Jupiter token cache on mount
  useEffect(() => { loadJupiterTokenList(); }, []);

  // Quando o cache resolver metadados de um mint desconhecido (Helius DAS),
  // atualiza o símbolo dos tokens já carregados no estado.
  useEffect(() => {
    return subscribeTokenCache(() => {
      setTokens((prev) => {
        let changed = false;
        const next = prev.map((t) => {
          if (t.symbol && !t.symbol.includes('...')) return t;
          const info = resolveToken(t.mint);
          if (info.name === 'Unknown Token') return t;
          changed = true;
          return { ...t, symbol: info.symbol, decimals: t.decimals ?? info.decimals };
        });
        return changed ? next : prev;
      });
    });
  }, []);

  const fetchBalances = useCallback(async (): Promise<{ solBalance: number; tokens: TokenInfo[] } | null> => {
    if (!activeAddress) {
      setSolBalance(0);
      setTokens([]);
      setLastFetchedBalanceAddress(null);
      return { solBalance: 0, tokens: [] };
    }

    console.log('[UnifiedWallet] 🔍 Fetching on-chain balances for active address:', activeAddress, '| type:', activeWalletType);

    // Abertura instantânea: mostra o último saldo conhecido desta carteira
    // enquanto a leitura real acontece.
    if (lastFetchedBalanceAddressRef.current !== activeAddress) {
      const cached = readBalanceCache(activeAddress);
      if (cached) {
        setSolBalance(cached.solBalance);
        setTokens(cached.tokens);
        setLastFetchedBalanceAddress(activeAddress);
      }
    }

    setIsLoadingBalance(true);

    type RpcResult = Awaited<ReturnType<typeof fetchBalancesFromRpc>>;

    const applyResults = (list: RpcResult[]) => {
      const mergedTokens = new Map<string, TokenInfo>();
      let nextSolBalance = 0;

      for (const result of list) {
        nextSolBalance = Math.max(nextSolBalance, result.solBalance);
        result.tokenMap.forEach((token, mint) => {
          const existing = mergedTokens.get(mint);
          if (!existing || token.amount > existing.amount) {
            mergedTokens.set(mint, token);
          }
        });
      }

      const finalTokens = Array.from(mergedTokens.values()).sort((a, b) => b.amount - a.amount);
      // Mint sem metadados: resolve em segundo plano via Jupiter/Helius DAS.
      // Quando resolver, o efeito inscrito no cache atualiza o símbolo no estado.
      for (const token of finalTokens) {
        if (!token.symbol || token.symbol.includes('...')) {
          void resolveTokenAsync(token.mint);
        }
      }
      // Só troca o estado quando algo realmente mudou — assim as leituras de
      // rotina não fazem a tela recalcular/piscar sem motivo.
      setSolBalance((prev) => (prev === nextSolBalance ? prev : nextSolBalance));
      setTokens((prev) => {
        const same =
          prev.length === finalTokens.length &&
          prev.every((t, i) => t.mint === finalTokens[i].mint && t.amount === finalTokens[i].amount);
        return same ? prev : finalTokens;
      });
      setLastFetchedBalanceAddress(activeAddress);
      writeBalanceCache(activeAddress, nextSolBalance, finalTokens);
      balanceFailures.current = 0;
      return { solBalance: nextSolBalance, tokens: finalTokens };
    };

    try {
      const pending = BALANCE_RPC_URLS.map((rpcUrl) => fetchBalancesFromRpc(rpcUrl, activeAddress));
      const collected: RpcResult[] = [];

      // Aplica o primeiro provedor que responder (não espera o mais lento) e
      // completa com os demais logo em seguida.
      const first = await new Promise<RpcResult | null>((resolve) => {
        let remaining = pending.length;
        let resolved = false;
        pending.forEach((p) => {
          p.then((r) => {
            collected.push(r);
            if (!resolved) { resolved = true; resolve(r); }
          }).catch(() => { /* provedor indisponível */ })
            .finally(() => {
              remaining -= 1;
              if (remaining === 0 && !resolved) { resolved = true; resolve(null); }
            });
        });
      });

      if (!first) {
        throw new Error('Nenhum RPC conseguiu carregar os saldos on-chain.');
      }

      const applied = applyResults([first]);

      // Consolidação em segundo plano com os provedores restantes.
      void Promise.allSettled(pending).then(() => {
        if (collected.length > 1) applyResults(collected);
      });

      console.log('[UnifiedWallet] ✅ Balances loaded:', {
        sol: applied.solBalance,
        tokenCount: applied.tokens.length,
      });

      return applied;
    } catch (err) {
      console.error('[Wallet] Error fetching balances:', err);
      // Libera a tela já na primeira falha. O último saldo em cache permanece
      // visível e a atualização automática tenta novamente em segundo plano.
      balanceFailures.current += 1;
      setLastFetchedBalanceAddress(activeAddress);
      return null;
    } finally {
      setIsLoadingBalance(false);
      setRefreshKey(prev => prev + 1);
    }
  }, [activeAddress, activeWalletType]);

  useEffect(() => {
    fetchBalances();
    // Pausa a atualização automática quando a aba está em segundo plano e
    // revalida ao voltar — evita rajadas de chamadas concorrentes.
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchBalances();
    }, 30000);
    const onVisible = () => {
      if (!document.hidden) fetchBalances();
    };
    document.addEventListener('visibilitychange', onVisible);
    // Após qualquer operação (resgate, depósito, troca), relê os saldos na
    // hora e mais algumas vezes enquanto a rede assenta o novo saldo.
    let opTimers: ReturnType<typeof setTimeout>[] = [];
    const onPortfolioUpdated = () => {
      opTimers.forEach(clearTimeout);
      opTimers = [0, 2000, 5000, 10000].map((ms) => setTimeout(() => { void fetchBalances(); }, ms));
    };
    window.addEventListener('portfolio-updated', onPortfolioUpdated);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('portfolio-updated', onPortfolioUpdated);
      opTimers.forEach(clearTimeout);
    };
  }, [fetchBalances]);

  // Live ref to wallets — ensures multi-tx flows (e.g., Meteora) always read the
  // latest Privy wallets array, even if it was momentarily empty when the callback was created.
  const walletsRef = useRef(wallets);
  useEffect(() => { walletsRef.current = wallets; }, [wallets]);

  const activeAddressRef = useRef(activeAddress);
  useEffect(() => { activeAddressRef.current = activeAddress; }, [activeAddress]);

  const authenticatedRef = useRef(authenticated);
  useEffect(() => { authenticatedRef.current = authenticated; }, [authenticated]);

  const signTransactionFn = useCallback(async (tx: Transaction): Promise<Transaction> => {
    // If authenticated but wallets ref is empty, wait up to 8s (Privy hydration race for multi-tx flows)
    if (authenticatedRef.current && (!walletsRef.current || walletsRef.current.length === 0)) {
      const start = Date.now();
      while ((!walletsRef.current || walletsRef.current.length === 0) && Date.now() - start < 8000) {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    return await signLegacyTransaction(tx, walletsRef.current as any[], activeAddressRef.current ?? undefined);
  }, []);

  const disconnectExternalWallets = useCallback(async () => {
    try {
      const externalWallets = (walletsRef.current ?? []).filter(
        (w: any) => w?.walletClientType && w.walletClientType !== 'privy'
      );
      for (const w of externalWallets as any[]) {
        try { await w?.disconnect?.(); } catch { /* noop */ }
      }
      const injected = (typeof window !== 'undefined' ? (window as any).solana : null);
      try { await injected?.disconnect?.(); } catch { /* noop */ }
    } catch { /* noop */ }
  }, []);

  const login = useCallback(() => {
    // Voltar para a Whaile Wallet desconecta qualquer carteira externa ativa.
    applyPreference('whaile');
    void disconnectExternalWallets();
    setExternalAddress(null);
    setExternalWalletClientType(null);
    if (!authenticated) privyLogin();
  }, [privyLogin, authenticated, applyPreference, disconnectExternalWallets]);
  const connectExternalWallet = useCallback(() => {
    privyConnectWallet({ walletChainType: 'solana-only' });
  }, [privyConnectWallet]);
  const logout = useCallback(async () => {
    // Desconecta wallet externa (Phantom etc.) se conectada sem sessão Privy
    await disconnectExternalWallets();
    try { await privyLogout(); } catch { /* noop */ }
    applyPreference('whaile');
    setIsLocked(false); setPrivyAddress(null); setExternalAddress(null); setExternalWalletClientType(null); setSolBalance(0); setTokens([]); setLastFetchedBalanceAddress(null);
  }, [privyLogout, applyPreference, disconnectExternalWallets]);
  const lock = useCallback(() => setIsLocked(true), []);
  const unlock = useCallback(() => setIsLocked(false), []);

  const value: UnifiedWalletContextType = {
    isAuthenticated: authenticated || !!externalAddress,
    walletAddress: activeAddress,
    solBalance, tokens, isLocked, login, connectExternalWallet, logout, lock, unlock,
    isLoadingBalance, refreshBalance: fetchBalances, refreshKey,
    walletType: activeWalletType,
    address: activeAddress, signer: null, signTransaction: signTransactionFn,
    isConnected: !!activeAddress,

    isLoading: !ready, chainId: null,
    switchWalletType: async (type) => {
      if (type === 'external') { connectExternalWallet(); return; }
      if (type === 'whaile') { login(); }
    },
    disconnectWallet: () => { logout(); },
    lockAllWallets: lock, unlockWallet: unlock,
    isWalletLocked: isLocked,
    externalAccount: externalAddress,
    isExternalConnected,
    externalWalletClientType: isExternalConnected ? externalWalletClientType : null,

    privyAddress: effectivePrivyAddress,
    isPrivyConnected: authenticated && !!effectivePrivyAddress,
    isWalletReady: walletCanSign,
    // Pronto assim que os saldos desta carteira já foram carregados uma vez.
    // Atualizações em segundo plano não voltam ao estado "carregando", para a
    // tela não piscar a cada leitura.
    isBalanceReady: !!activeAddress && lastFetchedBalanceAddress === activeAddress,

  };

  return (
    <UnifiedWalletContext.Provider value={value}>
      {children}
    </UnifiedWalletContext.Provider>
  );
};

// Canonical provider alias — single source of truth.
// Must be rendered inside <PrivyProvider> (see PrivyWrapper).
export const UnifiedWalletProvider = UnifiedWalletProviderInner;

export const useUnifiedWallet = () => {
  const context = useContext(UnifiedWalletContext);
  if (!context) throw new Error('useUnifiedWallet must be used within UnifiedWalletProvider');
  return context;
};

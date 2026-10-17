
import { useState, useEffect, useCallback, useMemo } from 'react';
import { CryptoPrice } from './types';
import { fetchCryptoData } from './coingeckoApi';
import { priceStore } from './price/priceStore';
import { usePriceUpdateService } from './price/priceUpdateService';
import { PRICE_CONFIG } from './price/priceConfig';
import { MOCK_TOKEN_PRICES } from '@/config/knownTokens';
import { XSTOCKS } from '@/config/xstocks';
import { getXStockUsdPrice } from '@/services/solana/xstockPriceCache';
import { useSharedPoll } from '@/utils/sharedPoll';
import { useMintPrices } from '@/hooks/useMintPrices';
import { SOLANA_KNOWN_TOKENS } from '@/config/knownTokens';

const STABLE_PRICE_SYMBOLS = new Set(['USDC', 'USDT', 'DAI', 'PYUSD']);

const fetchXStockPrices = async (): Promise<CryptoPrice[] | null> => {
  const results = await Promise.all(
    XSTOCKS.map(async (s) => {
      const price = await getXStockUsdPrice(s.symbol);
      return {
        symbol: s.symbol,
        name: s.name,
        price,
        change24h: 0,
        volume24h: 0,
        marketCap: 0,
        lastUpdated: new Date().toISOString(),
        image: s.logoURI,
      } as CryptoPrice;
    }),
  );
  const valid = results.filter((p) => p.price > 0);
  return valid.length ? valid : null;
};

// Tokens com preço determinístico/administrado. Não inclui SOL/BTC/ETH:
// saldos reais não podem começar com preço mockado e depois corrigir.
const WHAILE_DEX_TOKENS: CryptoPrice[] = [
  {
    symbol: 'WHAI',
    name: 'Whaile Token',
    price: MOCK_TOKEN_PRICES['WHAI'] || 0.10,
    change24h: 0,
    volume24h: 0,
    marketCap: 0,
    lastUpdated: new Date().toISOString()
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    price: 1,
    change24h: 0,
    volume24h: 0,
    marketCap: 0,
    lastUpdated: new Date().toISOString()
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    price: 1,
    change24h: 0,
    volume24h: 0,
    marketCap: 0,
    lastUpdated: new Date().toISOString()
  }
];

let backgroundSubscribers = 0;
let backgroundTimer: number | null = null;

const runBackgroundPriceCheck = async (
  hasSignificantChange: (a: CryptoPrice[], b: CryptoPrice[]) => boolean,
) => {
  // Aba em segundo plano: não gasta rede nem trava ao voltar
  if (typeof document !== 'undefined' && document.hidden) return;
  const timeSinceLastUpdate = Date.now() - priceStore.lastUpdate.getTime();
  if (timeSinceLastUpdate < PRICE_CONFIG.UPDATE_INTERVAL) return;

  try {
    const newPrices = await fetchCryptoData();
    if (newPrices.length > 0 && hasSignificantChange(priceStore.prices, newPrices)) {
      priceStore.updatePrices(newPrices);
    }
  } catch (err) {
    console.error('Background price update error:', err);
  }
};

export const useCryptoPrices = () => {
  // Use local state that will sync with the global store
  const [prices, setPrices] = useState<CryptoPrice[]>(priceStore.prices);
  const [isLoading, setIsLoading] = useState<boolean>(priceStore.isLoading);
  const [error, setError] = useState<string | null>(priceStore.error);
  const [lastUpdate, setLastUpdate] = useState<Date>(priceStore.lastUpdate);
  const [xstockPrices, setXstockPrices] = useState<CryptoPrice[]>([]);

  const { updatePrices, hasSignificantChange, refreshPrices, cleanup } = usePriceUpdateService();

  // Preços das xStocks via Jupiter: UM fetch e UM timer para todo o app
  // (sharedPoll), em vez de um par por componente montado.
  const sharedXstocks = useSharedPoll<CryptoPrice[]>('xstock-prices', fetchXStockPrices, 60_000);
  useEffect(() => {
    if (sharedXstocks) setXstockPrices(sharedXstocks);
  }, [sharedXstocks]);
  
  // Combinar preços da API com tokens Whaile DEX
  const combinedPrices = useMemo(() => {
    const apiPrices = prices || [];
    const result = [...apiPrices];
    
    // Adicionar tokens Whaile que não estão na lista
    for (const token of WHAILE_DEX_TOKENS) {
      const exists = result.some(p => p.symbol.toUpperCase() === token.symbol.toUpperCase());
      if (!exists) {
        result.push(token);
      } else {
        // Atualizar preço do token existente se for um token Whaile (usar preço mock)
        const index = result.findIndex(p => p.symbol.toUpperCase() === token.symbol.toUpperCase());
        if (index >= 0 && (token.symbol === 'WHAI')) {
          // Para tokens custom, manter o preço mock
          if (token.symbol === 'WHAI') {
            result[index] = { ...result[index], price: MOCK_TOKEN_PRICES['WHAI'] || 0.10 };
          }
        }
      }
    }

    // Merge preços das xStocks (fonte: Jupiter). Upsert por símbolo.
    for (const xs of xstockPrices) {
      const idx = result.findIndex(p => p.symbol.toUpperCase() === xs.symbol.toUpperCase());
      if (idx >= 0) result[idx] = { ...result[idx], ...xs };
      else result.push(xs);
    }

    return result;
  }, [prices, xstockPrices]);
  
  // Sync local state with global store when it changes
  useEffect(() => {
    const handleStoreUpdate = () => {
      setPrices(priceStore.prices);
      setIsLoading(priceStore.isLoading);
      setError(priceStore.error);
      setLastUpdate(priceStore.lastUpdate);
    };
    
    // Add listener to the store
    priceStore.listeners.add(handleStoreUpdate);
    
    // Initial data fetch only once when component mounts
    if (priceStore.prices.length === 0 || (priceStore.prices.length > 0 && priceStore.prices[0].lastUpdated)) {
      const lastUpdateTimestamp = priceStore.prices[0]?.lastUpdated 
        ? new Date(priceStore.prices[0].lastUpdated).getTime() 
        : 0;
      
      const now = new Date().getTime();
      const isDataStale = (now - lastUpdateTimestamp) > PRICE_CONFIG.UPDATE_INTERVAL;
      
      if (isDataStale) {
        console.log("Initial price data is stale, refreshing...");
        refreshPrices();
      } else {
        console.log("Using existing price data");
        priceStore.setLoading(false);
      }
    } else {
      console.log("No price data, fetching initial data...");
      refreshPrices();
    }
    
    // Cleanup function
    return () => {
      cleanup();
      priceStore.listeners.delete(handleStoreUpdate);
    };
  }, [refreshPrices, cleanup]);
  
  // Atualização de fundo: UM timer para todo o app, mesmo com dezenas de
  // componentes usando o hook (antes era um timer por componente).
  useEffect(() => {
    backgroundSubscribers += 1;
    if (backgroundTimer === null) {
      backgroundTimer = window.setInterval(() => {
        void runBackgroundPriceCheck(hasSignificantChange);
      }, PRICE_CONFIG.UPDATE_INTERVAL);
    }

    return () => {
      backgroundSubscribers -= 1;
      if (backgroundSubscribers <= 0 && backgroundTimer !== null) {
        window.clearInterval(backgroundTimer);
        backgroundTimer = null;
        backgroundSubscribers = 0;
      }
    };
  }, [hasSignificantChange]);

  const getPriceBySymbol = useCallback((symbol: string): CryptoPrice | undefined => {
    const foundPrice = combinedPrices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase());
    
    // Fallback apenas para stables e tokens administrados; nunca para SOL/BTC/ETH.
    if (!foundPrice) {
      const upper = symbol.toUpperCase();
      const mockPrice = STABLE_PRICE_SYMBOLS.has(upper) ? 1 : upper === 'WHAI' ? MOCK_TOKEN_PRICES.WHAI : 0;
      if (mockPrice) {
        return {
          symbol: upper,
          name: symbol,
          price: mockPrice,
          change24h: 0,
          volume24h: 0,
          marketCap: 0,
          lastUpdated: new Date().toISOString()
        };
      }
    }
    
    return foundPrice;
  }, [combinedPrices]);

  return { 
    prices: combinedPrices, // Retornar preços combinados
    isLoading, 
    error, 
    getPriceBySymbol,
    lastUpdate,
    refreshPrices
  };
};

// Hook for a single crypto price
export const useCryptoPrice = (symbol: string, mint?: string) => {
  const { prices, isLoading, error, refreshPrices } = useCryptoPrices();
  const { getPriceByMint } = useMintPrices(mint ? [mint] : []);
  const mintPrice = mint ? getPriceByMint(mint) : undefined;
  
  const price = useMemo(() => 
    prices.find(p => p.symbol.toUpperCase() === symbol.toUpperCase()),
    [prices, symbol]
  );
  
  const knownMint = mint && (SOLANA_KNOWN_TOKENS.some(t => t.address === mint && t.symbol.toUpperCase() === symbol.toUpperCase()) || XSTOCKS.some(t => t.mint === mint && t.symbol.toUpperCase() === symbol.toUpperCase()));
  const resolvedPrice = mintPrice ? { symbol, name: symbol, price: mintPrice.price, change24h: mintPrice.change24h ?? 0, volume24h: 0, marketCap: 0, lastUpdated: new Date(mintPrice.updatedAt).toISOString() } : (!mint || knownMint ? price : undefined);
  return { price: resolvedPrice, isLoading, error, refreshPrices };
};

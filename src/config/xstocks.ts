/**
 * CONFIG: xStocks (Backed Finance) — ações tokenizadas na Solana
 *
 * Cada token representa 1:1 uma ação real, custodiada pela Backed Finance (Suíça).
 * Preços e swaps são obtidos via Jupiter (mesma infra dos outros tokens).
 * Decimais: 8 (padrão xStocks). Fracionamento é permitido.
 */

import { getStockLogo } from './stockLogos';

export interface XStock {
  symbol: string;        // Símbolo do token (ex: "AAPLx")
  ticker: string;        // Ticker da ação real (ex: "AAPL")
  name: string;          // Nome da empresa
  mint: string;          // Endereço do mint na Solana (base58)
  decimals: number;      // Padrão xStocks = 8
  logoURI?: string;
}

// Backed Finance xStocks — endereços verificados na Jupiter.
// Se algum mint estiver incorreto/indisponível, findTokenBySymbol via Jupiter
// enrichment resolve automaticamente pelo símbolo.
const XSTOCK_CATALOG: XStock[] = [
  {
    symbol: 'MUx', ticker: 'MU', name: 'Micron Technology',
    mint: 'XsQLZycSZ7QnBBdBXQaTbQdiUcbRqjNJgyBGAMzhHav', decimals: 8,
  },
  {
    symbol: 'SNDKx', ticker: 'SNDK', name: 'SanDisk',
    mint: 'Xswbpc8UqU6e1j9QZEWCjBMjyvz4twqD7PCy6j2e7jj', decimals: 8,
  },
  {
    symbol: 'TTWOx',
    ticker: 'TTWO',
    name: 'Take-Two Interactive (Rockstar/GTA)',
    mint: 'XssvmC28hqLgtT5kf8R8eAv3mejy4XftJ6MXB8QywTa',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/TTWOx.png',
  },
  {
    symbol: 'AAPLx',
    ticker: 'AAPL',
    name: 'Apple',
    mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/AAPLx.png',
  },
  {
    symbol: 'TSLAx',
    ticker: 'TSLA',
    name: 'Tesla',
    mint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/TSLAx.png',
  },
  {
    symbol: 'NVDAx',
    ticker: 'NVDA',
    name: 'Nvidia',
    mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/NVDAx.png',
  },
  {
    symbol: 'MSFTx',
    ticker: 'MSFT',
    name: 'Microsoft',
    mint: 'XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/MSFTx.png',
  },
  {
    symbol: 'GOOGLx',
    ticker: 'GOOGL',
    name: 'Google (Alphabet)',
    mint: 'XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/GOOGLx.png',
  },
  {
    symbol: 'METAx',
    ticker: 'META',
    name: 'Meta (Facebook)',
    mint: 'Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/METAx.png',
  },
  {
    symbol: 'AMZNx',
    ticker: 'AMZN',
    name: 'Amazon',
    mint: 'Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/AMZNx.png',
  },
  {
    symbol: 'COINx',
    ticker: 'COIN',
    name: 'Coinbase',
    mint: 'Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/COINx.png',
  },
  {
    symbol: 'MSTRx',
    ticker: 'MSTR',
    name: 'MicroStrategy',
    mint: 'XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/MSTRx.png',
  },
  {
    symbol: 'SPYx',
    ticker: 'SPY',
    name: 'S&P 500 (SPY ETF)',
    mint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/SPYx.png',
  },
  {
    symbol: 'MRVLx',
    ticker: 'MRVL',
    name: 'Marvell Technology',
    mint: 'XsuxRGDzbLjnJ72v74b7p9VY6N66uYgTCyfwwRjVCJA',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/MRVLx.png',
  },
  {
    symbol: 'AVGOx',
    ticker: 'AVGO',
    name: 'Broadcom',
    mint: 'XsgSaSvNSqLTtFuyWPBhK9196Xb9Bbdyjj4fH3cPJGo',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/AVGOx.png',
  },
  {
    symbol: 'AMDx',
    ticker: 'AMD',
    name: 'Advanced Micro Devices',
    mint: 'XsXcJ6GZ9kVnjqGsjBnktRcuwMBmvKWh8S93RefZ1rF',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/AMDx.png',
  },
  {
    symbol: 'PLTRx',
    ticker: 'PLTR',
    name: 'Palantir',
    mint: 'XsoBhf2ufR8fTyNSjqfU71DYGaE6Z3SUGAidpzriAA4',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/PLTRx.png',
  },
  {
    symbol: 'NFLXx',
    ticker: 'NFLX',
    name: 'Netflix',
    mint: 'XsEH7wWfJJu2ZT3UCFeVfALnVA6CP5ur7Ee11KmzVpL',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/NFLXx.png',
  },
  {
    symbol: 'ADBEx',
    ticker: 'ADBE',
    name: 'Adobe',
    mint: 'XsDZMGEU8zadWFCkTtPBoPWYcUX3JHVmghnwf2Mve2q',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/ADBEx.png',
  },
  {
    symbol: 'CRWDx',
    ticker: 'CRWD',
    name: 'CrowdStrike',
    mint: 'Xs7xXqkcK7K8urEqGg52SECi79dRp2cEKKuYjUePYDw',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/CRWDx.png',
  },
  {
    symbol: 'HOODx',
    ticker: 'HOOD',
    name: 'Robinhood',
    mint: 'XsvNBAYkrDRNhA7wPHQfX3ZUXZyZLdnCQDfHZ56bzpg',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/HOODx.png',
  },
  {
    symbol: 'RKLBx',
    ticker: 'RKLB',
    name: 'Rocket Lab',
    mint: 'XsKSh3QDynp6oms9yHjZXbZo3pKzUBoqUFKPHS2g9Bh',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/RKLBx.png',
  },
  {
    symbol: 'SPCXx',
    ticker: 'SPCX',
    name: 'SpaceX',
    mint: 'Xs3oZwbHvqis4NYcf4YKWmEia2eC84wSiVrcYcTqpH8',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/SPCXx.png',
  },
  {
    symbol: 'XOMx',
    ticker: 'XOM',
    name: 'ExxonMobil',
    mint: 'XsaHND8sHyfMfsWPj6kSdd5VwvCayZvjYgKmmcNL5qh',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/XOMx.png',
  },
  {
    symbol: 'CVXx',
    ticker: 'CVX',
    name: 'Chevron',
    mint: 'XsNNMt7WTNA2sV3jrb1NNfNgapxRF5i4i6GcnTRRHts',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/CVXx.png',
  },
  {
    symbol: 'NEEx',
    ticker: 'NEE',
    name: 'NextEra Energy',
    mint: 'Xs4f5EbxL1bB89N7ADF7smF8fXxifJa3t6SexZufBWA',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/NEEx.png',
  },
  {
    symbol: 'AEPx',
    ticker: 'AEP',
    name: 'American Electric Power',
    mint: 'XsP8GpS93XjmDg5oVVCVqZsffkWadVCqZYp4BFFJnJm',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/AEPx.png',
  },
  {
    symbol: 'XLEx',
    ticker: 'XLE',
    name: 'Energia EUA (XLE ETF)',
    mint: 'Xs54CrhmpVp6uxZXwgSTegrRH2kShh88XFPzgf4BExu',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/XLEx.png',
  },
  {
    symbol: 'JPMx',
    ticker: 'JPM',
    name: 'JPMorgan Chase',
    mint: 'XsMAqkcKsUewDrzVkait4e5u4y8REgtyS7jWgCpLV2C',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/JPMx.png',
  },
  {
    symbol: 'BRK.Bx',
    ticker: 'BRK.B',
    name: 'Berkshire Hathaway',
    mint: 'Xs6B6zawENwAbWVi7w92rjazLuAr5Az59qgWKcNb45x',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/BRK.Bx.png',
  },
  {
    symbol: 'Vx',
    ticker: 'V',
    name: 'Visa',
    mint: 'XsqgsbXwWogGJsNcVZ3TyVouy2MbTkfCFhCGGGcQZ2p',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/Vx.png',
  },
  {
    symbol: 'MAx',
    ticker: 'MA',
    name: 'Mastercard',
    mint: 'XsApJFV9MAktqnAc6jqzsHVujxkGm9xcSUffaBoYLKC',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/MAx.png',
  },
  {
    symbol: 'QQQx',
    ticker: 'QQQ',
    name: 'Nasdaq 100 (QQQ ETF)',
    mint: 'Xs8S1uUs1zvS2p7iwtsG3b6fkhpvmwz4GYU3gWAmWHZ',
    decimals: 8,
    logoURI: 'https://xstocks-metadata.backed.fi/logos/tokens/QQQx.png',
  },
];

// Logo oficial da empresa (pelo ticker original); o da Backed fica só como reserva.
export const XSTOCKS: XStock[] = XSTOCK_CATALOG.map((s) => ({ ...s, logoURI: getStockLogo(s.ticker) || s.logoURI }));

export const XSTOCK_SYMBOLS = XSTOCKS.map((s) => s.symbol);
export const XSTOCK_SYMBOLS_UPPER = XSTOCK_SYMBOLS.map((s) => s.toUpperCase());

export const getXStockBySymbol = (symbol: string): XStock | undefined => {
  const up = symbol.toUpperCase();
  return XSTOCKS.find(
    (s) =>
      s.symbol.toUpperCase() === up ||
      s.ticker.toUpperCase() === up ||
      s.ticker.toUpperCase() + 'X' === up,
  );
};

export const isXStock = (symbol: string): boolean => !!getXStockBySymbol(symbol);

// Tokens aceitos como pagamento na aba Ações
export const PAY_WITH_TOKENS = ['SOL', 'USDC', 'USDT'];

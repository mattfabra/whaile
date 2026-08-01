/**
 * CONFIG: xStocks (Backed Finance) — ações tokenizadas na Solana
 *
 * Cada token representa 1:1 uma ação real, custodiada pela Backed Finance (Suíça).
 * Preços e swaps são obtidos via Jupiter (mesma infra dos outros tokens).
 * Decimais: 8 (padrão xStocks). Fracionamento é permitido.
 */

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
export const XSTOCKS: XStock[] = [
  {
    symbol: 'AAPLx',
    ticker: 'AAPL',
    name: 'Apple',
    mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/AAPL',
  },
  {
    symbol: 'TSLAx',
    ticker: 'TSLA',
    name: 'Tesla',
    mint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/TSLA',
  },
  {
    symbol: 'NVDAx',
    ticker: 'NVDA',
    name: 'Nvidia',
    mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/NVDA',
  },
  {
    symbol: 'MSFTx',
    ticker: 'MSFT',
    name: 'Microsoft',
    mint: 'XspzcW1PRtgf6Wj92HCiZdjzKCyFekVD8P5Ueh3dRMX',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/MSFT',
  },
  {
    symbol: 'GOOGLx',
    ticker: 'GOOGL',
    name: 'Google (Alphabet)',
    mint: 'XsCPL9dNWBMvFtTmwcCA5v3xWPSMEBCszbQdiLLq6aN',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/GOOGL',
  },
  {
    symbol: 'METAx',
    ticker: 'META',
    name: 'Meta (Facebook)',
    mint: 'Xsa62P5mvPszXL1krVUnU5ar38bBSVcWAB6fmPCo5Zu',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/META',
  },
  {
    symbol: 'AMZNx',
    ticker: 'AMZN',
    name: 'Amazon',
    mint: 'Xs3eBt7uRfJX8QUs4suhyU8p2M6DoUDrJyWBa8LLZsg',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/AMZN',
  },
  {
    symbol: 'COINx',
    ticker: 'COIN',
    name: 'Coinbase',
    mint: 'Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/COIN',
  },
  {
    symbol: 'MSTRx',
    ticker: 'MSTR',
    name: 'MicroStrategy',
    mint: 'XsP7xzNPvEHS1m6qfanPUGjNmdnmsLKEoNAnHjdxxyZ',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/MSTR',
  },
  {
    symbol: 'SPYx',
    ticker: 'SPY',
    name: 'S&P 500 (SPY ETF)',
    mint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W',
    decimals: 8,
    logoURI: 'https://assets.parqet.com/logos/symbol/SPY',
  },
];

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

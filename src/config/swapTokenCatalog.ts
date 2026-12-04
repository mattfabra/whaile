import { getLogoForSymbol } from './tokenLogos';

/** Curated identities shared by wallet metadata and manual swap selectors. */
export const SWAP_TOKEN_CATALOG = [
  { address: '6UpQcMAb5xMzxc7ZfPaVMgx3KqsvKZdT5U718BzD5We2', symbol: 'XRP', name: 'XRP', decimals: 6 },
  { address: 'ondohH8Vssxiqcy5u6Efi4AYN17KZrzQtv2a91dnrgW', symbol: 'ONDO', name: 'Ondo', decimals: 8 },
  { address: 'LinkhB3afbBKb2EQQu7s7umdZceV3wcvAUJhQAfQ23L', symbol: 'LINK', name: 'Chainlink', decimals: 9 },
  { address: 'KgV1GvrHQmRBY8sHQQeUKwTm2r2h8t4C8qt12Cw1HVE', symbol: 'AVAX', name: 'Avalanche', decimals: 8 },
  { address: 'AavE1kKKnesPw4MuRJmJ9jZs9QzEE8CPxQ3ViczUDfc1', symbol: 'AAVE', name: 'Aave', decimals: 8 },
  { address: '8FU95xFJhUUkyyCLU13HSzDLs7oC4QZdXQHL6SCeab36', symbol: 'UNI', name: 'Uniswap', decimals: 8 },
  { address: 'WXMRyRZhsa19ety5erZhHg4N3xj3EVN92u94422teJp', symbol: 'XMR', name: 'Monero', decimals: 12 },
  { address: '98sMhvDwXj1RQi5c5Mndm3vPe9cBqPrbLaufMXFNMh5g', symbol: 'HYPE', name: 'Hyperliquid', decimals: 9 },
  { address: 'A7bdiYdS5GjqGFtxf17ppRHtDKPkkRqbKtR27dxvQXaS', symbol: 'ZEC', name: 'Zcash', decimals: 8 },
  { address: '3ZLekZYq2qkZiSpnSvabjit34tUkjSwD1JFuW9as9wBG', symbol: 'wNEAR', name: 'NEAR Protocol', decimals: 9 },
  { address: 'PreANxuXjsy2pvisWWMNB6YaJNzr7681wJJr2rHsfTh', symbol: 'SPACEX', name: 'SpaceX PreStocks', decimals: 9 },
].map((token) => ({ ...token, logoURI: getLogoForSymbol(token.symbol) }));
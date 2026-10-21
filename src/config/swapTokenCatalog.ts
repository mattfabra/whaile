import { getLogoForSymbol } from './tokenLogos';

/** Curated identities shared by wallet metadata and manual swap selectors. */
export const SWAP_TOKEN_CATALOG = [
  { address: '6UpQcMAb5xMzxc7ZfPaVMgx3KqsvKZdT5U718BzD5We2', symbol: 'XRP', name: 'XRP', decimals: 6 },
  { address: 'ondohH8Vssxiqcy5u6Efi4AYN17KZrzQtv2a91dnrgW', symbol: 'ONDO', name: 'Ondo', decimals: 8 },
  { address: '2wpTofQ8SkACrkZWrZDjXPitYa8AwWgX8AfxdeBRRVLX', symbol: 'LINK', name: 'Chainlink', decimals: 8 },
  { address: 'KgV1GvrHQmRBY8sHQQeUKwTm2r2h8t4C8qt12Cw1HVE', symbol: 'AVAX', name: 'Avalanche', decimals: 8 },
  { address: '3vAs4D1WE6Na4tCgt4BApgFfENbm8WY7q4cSPD1yM4Cg', symbol: 'AAVE', name: 'Aave', decimals: 8 },
  { address: '8FU95xFJhUUkyyCLU13HSzDLs7oC4QZdXQHL6SCeab36', symbol: 'UNI', name: 'Uniswap', decimals: 8 },
].map((token) => ({ ...token, logoURI: getLogoForSymbol(token.symbol) }));
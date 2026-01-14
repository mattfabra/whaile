
// Configurações de staking
export const stakingConfig = {
  // Endereços dos contratos de staking (devem ser atualizados para produção)
  stakingContracts: {
    'ETH': '0x1234567890123456789012345678901234567890', // placeholder
    'BTC': '0x2345678901234567890123456789012345678901', // placeholder
    'USDT': '0x3456789012345678901234567890123456789012', // placeholder
    'SOL': '0x4567890123456789012345678901234567890123', // placeholder
    'ADA': '0x5678901234567890123456789012345678901234', // placeholder
    'AVAX': '0x6789012345678901234567890123456789012345', // placeholder
    'DOT': '0x7890123456789012345678901234567890123456', // placeholder
    'MATIC': '0x8901234567890123456789012345678901234567', // placeholder
  },
  
  // Contratos em redes de teste
  testnetContracts: {
    'ETH': '0xabcdef1234567890abcdef1234567890abcdef12', // contrato de teste
    'BTC': '0xbcdef1234567890abcdef1234567890abcdef123', // contrato de teste
    'USDT': '0xcdef1234567890abcdef1234567890abcdef1234', // contrato de teste
    'SOL': '0xdef1234567890abcdef1234567890abcdef12345', // contrato de teste
    'ADA': '0xef1234567890abcdef1234567890abcdef123456', // contrato de teste
    'AVAX': '0xf1234567890abcdef1234567890abcdef1234567', // contrato de teste
    'DOT': '0x0123456789abcdef0123456789abcdef01234567', // contrato de teste
    'MATIC': '0x123456789abcdef0123456789abcdef012345678', // contrato de teste
  },
  
  // Pools de staking disponíveis
  // ETH e WHAI são tokens fundamentais da WhAiLe DEX
  stakingPools: [
    { name: "Ethereum", symbol: "ETH", apy: "5.2%", tvl: "$4.5M", featured: true },
    { name: "Whaile Token", symbol: "WHAI", apy: "12.5%", tvl: "$500K", featured: true },
    { name: "Bitcoin", symbol: "BTC", apy: "3.5%", tvl: "$12.1M", featured: true },
    { name: "Tether", symbol: "USDT", apy: "2.8%", tvl: "$8.7M", featured: true },
    { name: "Wrapped Ether", symbol: "WETH", apy: "5.0%", tvl: "$2.1M", featured: true },
    { name: "Solana", symbol: "SOL", apy: "6.8%", tvl: "$2.2M", featured: true },
    { name: "Cardano", symbol: "ADA", apy: "5.5%", tvl: "$1.8M", featured: true },
    { name: "Avalanche", symbol: "AVAX", apy: "8.3%", tvl: "$1.2M" },
    { name: "Polkadot", symbol: "DOT", apy: "10.1%", tvl: "$950K" },
    { name: "Polygon", symbol: "MATIC", apy: "7.7%", tvl: "$780K" },
  ],
  
  // Limitações de staking
  limits: {
    minStakeAmount: 0.001,
    maxStakeAmount: 1000,
    minWithdrawAmount: 0.001
  },
  
  // Redes blockchain suportadas (produção)
  supportedNetworks: [
    { id: 1, name: "Ethereum Mainnet" },
    { id: 56, name: "Binance Smart Chain" },
    { id: 137, name: "Polygon" }
  ],
  
  // Redes de teste suportadas
  testNetworks: [
    { id: 11155111, name: "Sepolia Testnet", chainId: "0xaa36a7", rpcUrl: "https://ethereum-sepolia-rpc.publicnode.com", currencySymbol: "ETH", blockExplorer: "https://sepolia.etherscan.io", faucetUrl: "https://sepoliafaucet.com/", contracts: { token: "0x814cba55bcC89E95505fbC81E6a3F417135051D2", factory: "0xB8EC493f762b214fB4d2f9c2Ccd34a26B46cb96a", router: "0x22D82bE7D99Fad3E8BAfD3a06b8b6ea34a4d053c", liquidityMining: "0x0621034418586565a1029d81766bc1f59a995b60" } },
    { id: 97, name: "BSC Testnet", chainId: "0x61", rpcUrl: "https://bsc-testnet-rpc.publicnode.com", currencySymbol: "BNB", blockExplorer: "https://testnet.bscscan.com", faucetUrl: "https://testnet.binance.org/faucet-smart" }
  ],
  
  // Taxa de juros para modo de demonstração
  demoInterestRate: 0.00019, // ~7% APY daily compound rate
};

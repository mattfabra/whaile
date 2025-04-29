
// Configurações de staking
export const stakingConfig = {
  // Endereços dos contratos de staking (devem ser atualizados para produção)
  stakingContracts: {
    'ETH': '0x1234567890123456789012345678901234567890', // placeholder
    'BTC': '0x2345678901234567890123456789012345678901', // placeholder
    'SOL': '0x3456789012345678901234567890123456789012', // placeholder
    'ADA': '0x4567890123456789012345678901234567890123', // placeholder
    'DOT': '0x5678901234567890123456789012345678901234', // placeholder
    'AVAX': '0x6789012345678901234567890123456789012345', // placeholder
  },
  
  // Contratos em redes de teste
  testnetContracts: {
    'ETH': '0xabcdef1234567890abcdef1234567890abcdef12', // contrato de teste
    'BTC': '0xbcdef1234567890abcdef1234567890abcdef123', // contrato de teste
    'SOL': '0xcdef1234567890abcdef1234567890abcdef1234', // contrato de teste
    'ADA': '0xdef1234567890abcdef1234567890abcdef12345', // contrato de teste
    'DOT': '0xef1234567890abcdef1234567890abcdef123456', // contrato de teste
    'AVAX': '0xf1234567890abcdef1234567890abcdef1234567', // contrato de teste
  },
  
  // Pools de staking disponíveis
  stakingPools: [
    { name: "ETH Staking", symbol: "ETH", apy: "8.5%", tvl: "$4.5M", featured: true },
    { name: "BTC Staking", symbol: "BTC", apy: "5.2%", tvl: "$12.1M", featured: true },
    { name: "SOL Staking", symbol: "SOL", apy: "12.8%", tvl: "$2.2M", featured: true },
    { name: "ADA Staking", symbol: "ADA", apy: "10.5%", tvl: "$1.8M", featured: true },
    { name: "DOT Staking", symbol: "DOT", apy: "15.1%", tvl: "$950K" },
    { name: "AVAX Staking", symbol: "AVAX", apy: "11.3%", tvl: "$1.2M" },
    { name: "MATIC Staking", symbol: "MATIC", apy: "9.7%", tvl: "$780K" },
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
    { id: 5, name: "Goerli Testnet", chainId: "0x5", rpcUrl: "https://goerli.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161", currencySymbol: "ETH", blockExplorer: "https://goerli.etherscan.io", faucetUrl: "https://goerlifaucet.com/" },
    { id: 11155111, name: "Sepolia Testnet", chainId: "0xaa36a7", rpcUrl: "https://rpc.sepolia.org", currencySymbol: "ETH", blockExplorer: "https://sepolia.etherscan.io", faucetUrl: "https://sepoliafaucet.com/" },
    { id: 80001, name: "Mumbai Testnet", chainId: "0x13881", rpcUrl: "https://rpc-mumbai.maticvigil.com", currencySymbol: "MATIC", blockExplorer: "https://mumbai.polygonscan.com", faucetUrl: "https://faucet.polygon.technology/" },
    { id: 97, name: "BSC Testnet", chainId: "0x61", rpcUrl: "https://data-seed-prebsc-1-s1.binance.org:8545", currencySymbol: "BNB", blockExplorer: "https://testnet.bscscan.com", faucetUrl: "https://testnet.binance.org/faucet-smart" }
  ],
  
  // Taxa de juros para modo de demonstração
  demoInterestRate: 0.00019, // ~7% APY daily compound rate
};

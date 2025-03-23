
// Configurações de staking
export const stakingConfig = {
  // Endereços dos contratos de staking (devem ser atualizados para produção)
  stakingContracts: {
    'ETH': '0x1234567890123456789012345678901234567890', // placeholder
    'BTC': '0x2345678901234567890123456789012345678901', // placeholder
    'SOL': '0x3456789012345678901234567890123456789012', // placeholder
  },
  
  // Pools de staking disponíveis
  stakingPools: [
    { name: "ETH Staking", symbol: "ETH", apy: "8.5%", tvl: "$4.5M" },
    { name: "BTC Staking", symbol: "BTC", apy: "5.2%", tvl: "$12.1M" },
    { name: "SOL Staking", symbol: "SOL", apy: "12.8%", tvl: "$2.2M" },
  ],
  
  // Limitações de staking
  limits: {
    minStakeAmount: 0.001,
    maxStakeAmount: 1000,
    minWithdrawAmount: 0.001
  },
  
  // Redes blockchain suportadas
  supportedNetworks: [
    { id: 1, name: "Ethereum Mainnet" },
    { id: 56, name: "Binance Smart Chain" },
    { id: 137, name: "Polygon" }
  ],
  
  // Taxa de juros para modo de demonstração
  demoInterestRate: 0.00019, // ~7% APY daily compound rate
};

# 🚀 Guia de Deploy - Whaile DEX Smart Contracts

## 📋 Pré-requisitos

### 1. Ferramentas Necessárias
```bash
node --version  # v18 ou superior
npm --version   # v9 ou superior
```

### 2. Instalar Dependências
```bash
npm install
```

### 3. Compilar Contratos
```bash
npx hardhat compile
```

---

## ⚙️ Configuração

### 1. Criar Arquivo .env

Copie o arquivo de exemplo:
```bash
cp .env.example .env
```

### 2. Configurar Variáveis de Ambiente

Edite o arquivo `.env` com suas credenciais:

```env
# Private Key da wallet que fará o deploy (NUNCA COMPARTILHE!)
DEPLOYER_PRIVATE_KEY=0xsua_private_key_aqui

# URLs dos RPCs
SEPOLIA_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
MAINNET_RPC_URL=https://ethereum-rpc.publicnode.com

# API Keys para verificação (opcional mas recomendado)
ETHERSCAN_API_KEY=sua_api_key_aqui
BSCSCAN_API_KEY=sua_api_key_aqui
POLYGONSCAN_API_KEY=sua_api_key_aqui

# Configurações de Token
WHAILE_TOKEN_INITIAL_SUPPLY=1000000000
INITIAL_LIQUIDITY_ETH=1
INITIAL_LIQUIDITY_USDC=2000
```

### 3. Obter Credenciais

#### Private Key
⚠️ **ATENÇÃO**: Nunca use a private key da sua wallet principal!
- Crie uma nova wallet para deployment
- Exporte a private key do MetaMask: Settings → Security & Privacy → Show Private Key
- Adicione `0x` no início se não tiver

#### RPC URLs
- **Alchemy**: https://www.alchemy.com/ (gratuito até 300M compute units/mês)
- **Infura**: https://www.infura.io/ (gratuito até 100K requests/dia)
- Ou use RPCs públicos (mais lentos)

#### API Keys
- **Etherscan**: https://etherscan.io/myapikey
- **BscScan**: https://bscscan.com/myapikey
- **PolygonScan**: https://polygonscan.com/myapikey

---

## 💰 Preparar Fundos

### Testnet (Sepolia)
```bash
# 1. Obter ETH de faucet
https://sepoliafaucet.com/
https://www.alchemy.com/faucets/ethereum-sepolia

# 2. Verificar saldo
npx hardhat run scripts/check-balance.ts --network sepolia
```

### Mainnet
⚠️ **Custos estimados de gas (Ethereum Mainnet)**:
- Deploy completo: ~0.15-0.25 ETH (varia com gas price)
- Verificação: gratuito
- **Total recomendado**: 0.3-0.5 ETH na wallet

---

## 🎯 Deploy Passo a Passo

### FASE 1: Deploy Core (Factory, Router, Token)

#### Testnet (Sepolia)
```bash
# Deploy principal
npx hardhat run scripts/deploy.ts --network sepolia

# Aguarde confirmações (pode levar 1-2 minutos)
```

#### Mainnet
```bash
# Deploy principal (CUIDADO: custo real em ETH!)
npx hardhat run scripts/deploy.ts --network mainnet
```

**Output esperado:**
```
🚀 Starting Whaile DEX Deployment...
📦 Deploying WhaileToken...
✅ WhaileToken deployed to: 0x1234...
📦 Deploying WhaileFactory...
✅ WhaileFactory deployed to: 0x5678...
...
📋 DEPLOYMENT SUMMARY
WhaileToken: 0x1234...
WhaileFactory: 0x5678...
WhaileRouter: 0x9abc...
LiquidityMining: 0xdef0...
```

**⚠️ IMPORTANTE**: Salve todos os endereços exibidos!

---

### FASE 2: Deploy Staking

```bash
# 1. Adicionar endereço do token ao .env
echo "WHAILE_TOKEN_ADDRESS=0x1234..." >> .env

# 2. Deploy staking
npx hardhat run scripts/deploy-staking.ts --network sepolia

# Output esperado:
✅ WhaileStaking deployed to: 0xabcd...
```

---

### FASE 3: Deploy Governance

```bash
# Deploy governance (Timelock + Governor)
npx hardhat run scripts/deploy-governance.ts --network sepolia

# Output esperado:
✅ WhaileTimelock deployed to: 0xef01...
✅ WhaileGovernor deployed to: 0x2345...
```

---

## ✅ Verificação de Contratos

### Verificação Automática

Os scripts já exibem comandos de verificação. Execute-os:

```bash
# Exemplo para Token
npx hardhat verify --network sepolia 0x1234... "0xDeployerAddress"

# Exemplo para Router
npx hardhat verify --network sepolia 0x9abc... "0xFactoryAddress" "0xWETHAddress"
```

### Verificação Manual

Se falhar, use o Etherscan:
1. Acesse https://sepolia.etherscan.io/address/SEU_CONTRATO
2. Clique em "Verify and Publish"
3. Selecione:
   - Compiler: 0.8.20
   - Optimization: Yes (200 runs)
   - License: MIT

---

## 🔧 Pós-Deploy

### 1. Atualizar Frontend

Edite `src/config/contractAddresses.ts`:

```typescript
export const CONTRACT_ADDRESSES: Record<number, NetworkContracts> = {
  11155111: { // Sepolia
    WhaileToken: '0x1234...',
    WhaileFactory: '0x5678...',
    WhaileRouter: '0x9abc...',
    WETH: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
    LiquidityMining: '0xdef0...',
    WhaileStaking: '0xabcd...',
    WhaileGovernor: '0x2345...',
    WhaileTimelock: '0xef01...'
  }
};
```

### 2. Transferir Ownership (Mainnet)

⚠️ **CRÍTICO para Mainnet**:

```bash
# 1. Deploy Multi-Sig (Gnosis Safe)
https://app.safe.global/

# 2. Transferir ownership dos contratos
npx hardhat run scripts/transfer-ownership.ts --network mainnet
```

### 3. Configurar Rewards

```bash
# Transferir tokens para o contrato de mining
npx hardhat run scripts/fund-rewards.ts --network sepolia
```

---

## 🧪 Testes Pós-Deploy

### 1. Testar Funções Básicas

```bash
# Testar swap
npm run test:integration

# Ou teste manual no frontend
```

### 2. Verificar Segurança

```bash
# Rodar audit
npx ts-node scripts/security-audit.ts --network sepolia
```

---

## 🚨 Troubleshooting

### Erro: "insufficient funds"
```bash
# Verificar saldo
npx hardhat run scripts/check-balance.ts --network sepolia

# Obter mais ETH do faucet
```

### Erro: "nonce too low"
```bash
# Limpar cache
rm -rf cache artifacts

# Recompilar
npx hardhat compile
```

### Erro: "already deployed"
```bash
# Verificar se contrato já existe
npx hardhat run scripts/check-deployment.ts --network sepolia
```

### Erro de Verificação
```bash
# Aguardar 1-2 minutos após deploy
# Tentar novamente com --force
npx hardhat verify --force --network sepolia 0x1234...
```

---

## 📊 Checklist de Deploy

### Pré-Deploy
- [ ] Node.js v18+ instalado
- [ ] Dependências instaladas (`npm install`)
- [ ] Contratos compilados (`npx hardhat compile`)
- [ ] Arquivo `.env` configurado
- [ ] Private key configurada (wallet separada!)
- [ ] RPC URLs configuradas
- [ ] API keys configuradas (opcional)
- [ ] Fundos suficientes na wallet

### Deploy Testnet (Sepolia)
- [ ] Deploy Core (Factory, Router, Token, Mining)
- [ ] Deploy Staking
- [ ] Deploy Governance (Timelock, Governor)
- [ ] Verificar contratos no Etherscan
- [ ] Atualizar `contractAddresses.ts`
- [ ] Testar funções no frontend
- [ ] Rodar security audit

### Deploy Mainnet
- [ ] ✅ Todos os testes passando
- [ ] ✅ Security audit limpo
- [ ] ✅ Multi-sig wallet preparada
- [ ] Deploy Core
- [ ] Deploy Staking
- [ ] Deploy Governance
- [ ] Verificar contratos
- [ ] Transferir ownership para Multi-sig
- [ ] Fund rewards pools
- [ ] Atualizar frontend production
- [ ] Anunciar deploy

---

## 🔒 Segurança

### ⚠️ NUNCA:
- Compartilhe sua private key
- Faça commit do arquivo `.env`
- Use a wallet principal para deploy
- Deploy em mainnet sem auditar

### ✅ SEMPRE:
- Use wallet separada para deploy
- Faça backup das private keys
- Teste em testnet primeiro
- Use Multi-sig em mainnet
- Configure Timelock para funções admin
- Monitore contratos após deploy

---

## 📞 Suporte

- **Documentação**: `README_CONTRACTS.md`
- **Security Audit**: `SECURITY_AUDIT.md`
- **Issues**: GitHub Issues
- **Discord**: [seu-discord]

---

## 📝 Custos Estimados

### Testnet (Sepolia)
- **Total**: Gratuito (ETH de faucet)

### Mainnet (Ethereum)
Com gas price de 30 gwei:
- WhaileToken: ~0.02 ETH
- WhaileFactory: ~0.03 ETH
- WhaileRouter: ~0.04 ETH
- LiquidityMining: ~0.03 ETH
- WhaileStaking: ~0.02 ETH
- WhaileGovernor: ~0.03 ETH
- WhaileTimelock: ~0.02 ETH
- **Total estimado**: 0.19 ETH (~$500-600 USD)

*Preços variam com gas price. Use https://etherscan.io/gastracker*

---

## 🎉 Próximos Passos

Após deploy bem-sucedido:

1. ✅ **Liquidez Inicial**: Adicionar liquidez nos pools
2. ✅ **Marketing**: Anunciar o lançamento
3. ✅ **Monitoring**: Configurar alertas de monitoramento
4. ✅ **Documentation**: Documentar APIs públicas
5. ✅ **Community**: Criar governance proposals

---

**Boa sorte com seu deploy! 🚀**

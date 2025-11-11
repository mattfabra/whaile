# 🚀 FASE 6: Deploy Production - Whaile DEX

## ✅ Implementado

### 📚 Documentação Completa

#### 1. **DEPLOYMENT_GUIDE.md**
Guia completo de deployment com:
- ✅ Pré-requisitos e ferramentas necessárias
- ✅ Configuração de ambiente (.env)
- ✅ Obtenção de credenciais (Private Keys, RPC URLs, API Keys)
- ✅ Preparação de fundos (Testnet e Mainnet)
- ✅ Deploy passo a passo (3 fases)
- ✅ Verificação de contratos
- ✅ Pós-deploy (atualizar frontend, transferir ownership)
- ✅ Testes pós-deploy
- ✅ Troubleshooting completo
- ✅ Checklist de deploy
- ✅ Medidas de segurança
- ✅ Custos estimados

### 🛠️ Scripts Helper

#### 2. **scripts/check-balance.ts**
Verifica saldo da wallet e estima custos:
```bash
npx hardhat run scripts/check-balance.ts --network sepolia
```
- ✅ Mostra saldo atual
- ✅ Calcula gas price atual
- ✅ Estima custo total de deploy
- ✅ Verifica se há fundos suficientes
- ✅ Sugere faucets para testnet

#### 3. **scripts/check-deployment.ts**
Verifica status de deployment:
```bash
npx hardhat run scripts/check-deployment.ts --network sepolia
```
- ✅ Lista todos os contratos configurados
- ✅ Verifica se estão deployados
- ✅ Valida endereços (code check)
- ✅ Mostra resumo (deployed vs not deployed)
- ✅ Sugere próximos passos

#### 4. **scripts/deploy-all.ts**
Deploy completo automatizado:
```bash
npx hardhat run scripts/deploy-all.ts --network sepolia
```
- ✅ Verifica saldo antes de começar
- ✅ Deploy Fase 1: Core (Token, Factory, Router, Mining)
- ✅ Deploy Fase 2: Staking
- ✅ Deploy Fase 3: Governance (Timelock, Governor)
- ✅ Tratamento de erros entre fases
- ✅ Instruções de próximos passos

#### 5. **scripts/transfer-ownership.ts**
Transfere ownership para Multi-Sig (Mainnet):
```bash
npx hardhat run scripts/transfer-ownership.ts --network mainnet
```
- ✅ Valida endereço do Multi-Sig
- ✅ Lista contratos a transferir
- ✅ Verifica owner atual
- ✅ Transfere ownership de todos os contratos
- ✅ Confirmação de sucesso

---

## 📖 Como Usar

### 1. Preparação (5 minutos)

```bash
# Instalar dependências
npm install

# Criar .env
cp .env.example .env
# Editar .env com suas credenciais

# Compilar contratos
npx hardhat compile
```

### 2. Verificar Configuração (1 minuto)

```bash
# Verificar saldo
npx hardhat run scripts/check-balance.ts --network sepolia

# Output esperado:
# ✅ Sufficient funds for deployment!
```

### 3. Deploy Testnet (5-10 minutos)

**Opção A: Deploy Automático (Recomendado)**
```bash
npx hardhat run scripts/deploy-all.ts --network sepolia
```

**Opção B: Deploy Manual (Passo a Passo)**
```bash
# Fase 1: Core
npx hardhat run scripts/deploy.ts --network sepolia

# Adicionar WHAILE_TOKEN_ADDRESS ao .env
echo "WHAILE_TOKEN_ADDRESS=0x..." >> .env

# Fase 2: Staking
npx hardhat run scripts/deploy-staking.ts --network sepolia

# Fase 3: Governance
npx hardhat run scripts/deploy-governance.ts --network sepolia
```

### 4. Verificar Deploy (1 minuto)

```bash
npx hardhat run scripts/check-deployment.ts --network sepolia

# Output esperado:
# ✅ All contracts deployed successfully!
```

### 5. Atualizar Frontend (2 minutos)

Editar `src/config/contractAddresses.ts`:
```typescript
11155111: { // Sepolia
  WhaileToken: '0x...',      // Do output do deploy
  WhaileFactory: '0x...',
  WhaileRouter: '0x...',
  WETH: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
  LiquidityMining: '0x...',
  WhaileStaking: '0x...',
  WhaileGovernor: '0x...',
  WhaileTimelock: '0x...'
}
```

### 6. Verificar Contratos (5 minutos)

```bash
# Usar comandos exibidos no output do deploy
npx hardhat verify --network sepolia 0x... <CONSTRUCTOR_ARGS>
```

### 7. Testar (10 minutos)

```bash
# Testar no frontend
npm run dev

# Ou testar via script
npm run test:integration
```

---

## 🎯 Deploy Mainnet (PRODUÇÃO)

### ⚠️ PRÉ-REQUISITOS CRÍTICOS

- [ ] ✅ Todos os testes passando
- [ ] ✅ Security audit limpo (zero issues críticas)
- [ ] ✅ Deploy testnet validado
- [ ] ✅ Multi-Sig wallet criada (Gnosis Safe)
- [ ] ✅ 0.3-0.5 ETH na wallet de deploy
- [ ] ✅ RPC confiável (Alchemy/Infura)
- [ ] ✅ Backup da private key em local seguro
- [ ] ✅ Time preparado para monitoring

### Passo a Passo Mainnet

```bash
# 1. Verificar saldo
npx hardhat run scripts/check-balance.ts --network mainnet

# 2. Deploy (CUIDADO: custo real!)
npx hardhat run scripts/deploy-all.ts --network mainnet

# 3. Verificar deploy
npx hardhat run scripts/check-deployment.ts --network mainnet

# 4. Verificar contratos
# Usar comandos do output

# 5. Transferir ownership para Multi-Sig
# Adicionar ao .env: MULTISIG_ADDRESS=0x...
npx hardhat run scripts/transfer-ownership.ts --network mainnet

# 6. Atualizar frontend production
# Editar contractAddresses.ts com endereços mainnet
```

---

## 📊 Custos Estimados

### Testnet (Sepolia)
- **Total**: Gratuito (ETH de faucet)
- **Faucets**:
  - https://sepoliafaucet.com/
  - https://www.alchemy.com/faucets/ethereum-sepolia

### Mainnet (Ethereum)
Com gas price de 30 gwei:

| Contrato | Gas Estimado | Custo (ETH) | Custo (USD) |
|----------|--------------|-------------|-------------|
| WhaileToken | ~700K | 0.021 | ~$50 |
| WhaileFactory | ~1.2M | 0.036 | ~$90 |
| WhaileRouter | ~1.5M | 0.045 | ~$110 |
| LiquidityMining | ~1M | 0.030 | ~$75 |
| WhaileStaking | ~800K | 0.024 | ~$60 |
| WhaileGovernor | ~1.2M | 0.036 | ~$90 |
| WhaileTimelock | ~700K | 0.021 | ~$50 |
| **TOTAL** | **~7M** | **~0.21 ETH** | **~$525** |

*Preços estimados com ETH a $2,500 e gas a 30 gwei*

**💡 Dica**: Monitore gas prices em https://etherscan.io/gastracker
- Deploy em horários de baixo tráfego (fins de semana, madrugada UTC)
- Gas < 20 gwei = excelente
- Gas 20-50 gwei = aceitável
- Gas > 50 gwei = aguarde

---

## 🔧 Troubleshooting Rápido

### ❌ "insufficient funds"
```bash
npx hardhat run scripts/check-balance.ts --network sepolia
# Obter ETH do faucet
```

### ❌ "nonce too low"
```bash
rm -rf cache artifacts
npx hardhat compile
```

### ❌ "contract already deployed"
```bash
npx hardhat run scripts/check-deployment.ts --network sepolia
```

### ❌ Verificação falha
```bash
# Aguardar 1-2 minutos
npx hardhat verify --force --network sepolia 0x... <ARGS>
```

---

## ✅ Checklist Rápido

### Deploy Testnet
1. [ ] `npm install && npx hardhat compile`
2. [ ] Configurar `.env`
3. [ ] `npx hardhat run scripts/check-balance.ts --network sepolia`
4. [ ] `npx hardhat run scripts/deploy-all.ts --network sepolia`
5. [ ] `npx hardhat run scripts/check-deployment.ts --network sepolia`
6. [ ] Atualizar `contractAddresses.ts`
7. [ ] Verificar contratos
8. [ ] Testar no frontend

### Deploy Mainnet
1. [ ] ✅ Checklist testnet completo
2. [ ] ✅ Security audit limpo
3. [ ] ✅ Multi-sig criada
4. [ ] ✅ 0.3-0.5 ETH disponível
5. [ ] Deploy mainnet
6. [ ] Verificar contratos
7. [ ] Transferir ownership
8. [ ] Atualizar frontend
9. [ ] Monitoring ativo
10. [ ] Anunciar lançamento

---

## 📞 Recursos

- **Guia Completo**: `DEPLOYMENT_GUIDE.md`
- **Contratos**: `README_CONTRACTS.md`
- **Segurança**: `SECURITY_AUDIT.md`
- **Gnosis Safe**: https://app.safe.global/
- **Gas Tracker**: https://etherscan.io/gastracker
- **Alchemy RPCs**: https://www.alchemy.com/
- **Infura RPCs**: https://www.infura.io/

---

## 🎉 Próximo Após Deploy

1. **Liquidez Inicial**: Adicionar liquidez nos pools principais
2. **Marketing**: Anunciar lançamento nas redes sociais
3. **Monitoring**: Configurar alertas (Tenderly/Defender)
4. **Documentation**: API docs públicas
5. **Community**: Primeiras governance proposals

---

**Status**: ✅ Pronto para Deploy
**Tempo Total**: ~30 minutos (Testnet) / ~1 hora (Mainnet)
**Próximo Passo**: Executar checklist e começar deploy

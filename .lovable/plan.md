

## PR — Nova Estrutura Completa do Earn (4 Categorias)

### Resumo

Substituir a página `/staking` (3 tabs: Staking/Farming/Liquidez) por uma nova arquitetura com **4 categorias**: Staking, Liquidez (Padrão + Proteção), Farming, e Renda Real. Toda operação integrada com `useUnifiedWallet` (Privy + MetaMask).

---

### Arquitetura de Arquivos

```text
src/pages/Earn.tsx                    ← Nova página principal (substitui Staking.tsx)
src/components/earn/
  ├── EarnStaking.tsx                 ← Tab Staking (migra lógica atual do Staking.tsx)
  ├── EarnLiquidity.tsx               ← Tab Liquidez (sub-tabs: Padrão + Proteção)
  │   ├── StandardLiquidity.tsx       ← Liquidez Padrão (migra LiquidityPools)
  │   └── ProtectedLiquidity.tsx      ← Liquidez com Proteção (novo, "Coming Soon")
  ├── EarnFarming.tsx                 ← Tab Farming (migra FarmingPools)
  └── EarnRealYield.tsx               ← Tab Renda Real (novo, "Coming Soon")
      ├── BrazilAssets.tsx            ← Títulos BR
      └── USAAssets.tsx               ← Títulos EUA
```

---

### Tarefas

**1. Criar `src/pages/Earn.tsx`**
- 4 tabs: Staking, Liquidez, Farming, Renda Real
- Ícones: Coins, Droplets, Sprout, Landmark
- Wallet connection gate (igual ao atual) usando `useUnifiedWallet`
- URL params `?tab=` para deep linking
- Substituir `/staking` por `/earn` como rota principal

**2. Criar `EarnStaking.tsx`**
- Migrar toda a lógica de staking da atual `Staking.tsx` (useOnchainStaking, LockPeriodSelector, etc.)
- Layout conforme spec: resumo do produto, área de depósito (campo + Max + saldo), posições do usuário
- Botão "Travar e Começar" (renomear de "Fazer Staking")
- Manter integração com `useOnchainStaking` hook existente

**3. Criar `EarnLiquidity.tsx`**
- Sub-tabs: "Padrão" e "Com Proteção"
- **Padrão**: Migrar `LiquidityPools` existente, adaptar layout (seleção de par, depósito, participação %, taxas acumuladas, remover)
- **Com Proteção**: Componente "Coming Soon" com explicação do conceito (parte AMM + parte ativos estáveis/RWA). Marcado como "Em Preparação"

**4. Criar `EarnFarming.tsx`**
- Migrar `FarmingPools` existente
- Layout: lista pools elegíveis, depositar LP Token, recompensas acumuladas, resgatar, retirar LP
- Manter `useFarming` hook existente

**5. Criar `EarnRealYield.tsx`**
- Novo módulo "Renda Real" com sub-categorias Brasil e EUA
- Estado: "Coming Soon" para todas as sub-categorias
- UI: cards informativos para cada tipo de ativo (Títulos Públicos BR, Crédito Privado BR, Títulos Gov EUA, Crédito Privado EUA)
- Cada card mostra: nome, país, perfil (Estável/Moderado), rendimento estimado, frequência

**6. Atualizar rotas**
- `/earn` → nova página Earn
- `/staking` → redirect para `/earn?tab=staking`
- `/farming` → redirect para `/earn?tab=farming`
- `/dex` → redirect para `/earn?tab=liquidity`
- `/earn` sem param → tab Staking por default

**7. Componente de Wallet Gate reutilizável**
- Extrair lógica de "Conectar Carteira" como `WalletGate` component
- Detecta tipo de wallet (Privy embedded vs MetaMask)
- Botão único "Conectar Wallet" que abre seleção
- Reutilizado em todas as 4 tabs

---

### Detalhes Técnicos

**Integrações mantidas (sem mudança):**
- `useOnchainStaking` — staking on-chain existente
- `useFarming` — farming hook existente  
- `LiquidityPools` / `dexService` — liquidez existente
- `useUnifiedWallet` — wallet unificada (Privy + MetaMask)

**Módulos "Coming Soon":**
- Liquidez com Proteção e Renda Real exibem cards informativos sem funcionalidade ativa
- Seguem policy de "Under Preparation" (sem dados mockados)

**Arquivos deprecados/removidos:**
- `src/pages/Staking.tsx` → substituído por `Earn.tsx`
- `src/components/staking/StakingCard.tsx` → lógica migrada para `EarnStaking.tsx`


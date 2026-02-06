
# Plano de Correção: Rotas Quebradas e Conexão On-Chain Obrigatória

## Diagnóstico Completo

### Estado Atual das Rotas e Páginas

| Rota Carrossel | Destino | Status | Problema |
|----------------|---------|--------|----------|
| Trade | `/trade` | Funcional | OK - usa DEXSwap com useOnchainAssets |
| Crypto Market | `/trade?tab=market` | Funcional | OK - usa CryptoMarket |
| Earn | `/earn` | Funcional | Staking OK (on-chain), Farming usa MOCK DATA |
| Borrow | `/lending` | Funcional | USA useWallet() - DADOS LOCAIS, NÃO ON-CHAIN |
| Insurance | `/defi-insurance` | Funcional | USA modo demo/mock para cálculos |

### Problemas Identificados por Categoria

**1. Farming - Mock Data**
```typescript
// src/hooks/useYieldFarming.ts linha 55-83
const mockPools: FarmingPool[] = [
  { id: 0, name: 'WHAI-USDC LP', ... },
  { id: 1, name: 'WHAI-WETH LP', ... }
];
setPools(mockPools);
```
O hook tenta se conectar ao contrato LiquidityMining, mas retorna dados mockados.

**2. Lending/Borrow - Dados Locais**
```typescript
// src/pages/LendingPage.tsx linha 15
const { lendingPositions, borrowingPositions } = useWallet();
```
Usa WalletContext que mantém estado local, não lê da blockchain.

**3. Header - Analytics ainda presente**
O Header atual tem botão para Analytics, que deve ser removido conforme solicitado.

---

## Solução Proposta

### Fase 1: Remover Analytics do Header e Rotas

**Arquivo: `src/components/layout/Header.tsx`**

Remover o botão Analytics da navegação principal (linhas 150-158).

**Arquivo: `src/components/routing/AppRoutes.tsx`**

Manter rota `/analytics` mas remover do fluxo principal - pode ser acessada diretamente se necessário, mas não estará na navegação.

---

### Fase 2: Corrigir Farming para On-Chain

**Arquivo: `src/hooks/useYieldFarming.ts`**

Modificar para ler dados reais do contrato LiquidityMining quando disponível:

```typescript
const loadPools = useCallback(async () => {
  if (!address || !provider) return;
  
  setIsLoading(true);
  try {
    const contract = getMiningContract();
    
    // Se contrato existe, buscar dados on-chain
    if (contract) {
      const poolCount = await contract.poolLength();
      const loadedPools: FarmingPool[] = [];
      
      for (let i = 0; i < poolCount; i++) {
        const poolInfo = await contract.poolInfo(i);
        const userInfo = await contract.userInfo(i, address);
        const pending = await contract.pendingRewards(i, address);
        
        loadedPools.push({
          id: i,
          lpToken: poolInfo.lpToken,
          // ... mapear dados reais
        });
      }
      
      setPools(loadedPools);
    } else {
      // Fallback: mostrar que não há pools configurados
      setPools([]);
    }
  } finally {
    setIsLoading(false);
  }
}, [address, provider, getMiningContract]);
```

---

### Fase 3: Migrar Lending para On-Chain

**Problema:** LendingPage usa `useWallet()` que é estado local.

**Solução:** Criar `useOnchainLending` hook que lê dados da blockchain.

**Novo arquivo: `src/hooks/useOnchainLending.ts`**

```typescript
export const useOnchainLending = () => {
  const { address, signer } = useUnifiedWallet();
  const { provider, chainId } = useNetwork();
  
  // Por ora, sem contrato de lending deployado
  // Mostrar estado vazio indicando que não há posições on-chain
  
  const [positions, setPositions] = useState<LendingPosition[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Quando contrato for deployado, adicionar lógica de leitura
  
  return {
    lendingPositions: positions,
    borrowingPositions: [],
    isLoading,
    // ... operações on-chain
  };
};
```

**Modificar: `src/pages/LendingPage.tsx`**

```typescript
// Antes:
const { lendingPositions, borrowingPositions } = useWallet();

// Depois:
const { lendingPositions, borrowingPositions, isLoading } = useOnchainLending();
// OU mostrar mensagem clara de que lending on-chain ainda não está disponível
```

---

### Fase 4: Garantir Consistência de Wallet

Verificar que todas as páginas usam os hooks corretos:

| Página | Hook Atual | Hook Correto |
|--------|-----------|--------------|
| Trade | useUnifiedWallet + useOnchainAssets | OK |
| Earn/Staking | useUnifiedWallet + useOnchainStaking | OK |
| Earn/Farming | useUnifiedWallet + useYieldFarming | Precisa corrigir useYieldFarming |
| Lending | useWallet (local) | useUnifiedWallet + useOnchainLending |
| Insurance | useDeFiInsurance | Adicionar integração on-chain |

---

### Fase 5: Atualizar UI para Indicar Estado On-Chain

Adicionar indicadores visuais em todas as páginas:

**Componente: On-Chain Status Badge**

```typescript
const OnChainStatusBadge = ({ isOnChain, contractAddress }) => (
  <Badge variant={isOnChain ? "default" : "secondary"}>
    {isOnChain ? (
      <>
        <Link className="h-3 w-3 mr-1" />
        On-Chain
      </>
    ) : (
      <>
        <AlertTriangle className="h-3 w-3 mr-1" />
        Contrato não deployado
      </>
    )}
  </Badge>
);
```

---

## Arquivos a Modificar

| Arquivo | Ação | Descrição |
|---------|------|-----------|
| `src/components/layout/Header.tsx` | Modificar | Remover botão Analytics |
| `src/hooks/useYieldFarming.ts` | Modificar | Remover mock, ler dados on-chain |
| `src/hooks/useOnchainLending.ts` | Criar | Hook para lending on-chain |
| `src/pages/LendingPage.tsx` | Modificar | Usar useOnchainLending ou mostrar estado vazio |
| `src/components/earn/FarmingContent.tsx` | Modificar | Adicionar indicador de status on-chain |

---

## Contratos Necessários (Não Deployados)

Para que Farming e Lending funcionem 100% on-chain, os seguintes contratos precisam ser deployados:

| Contrato | Status | Endereço |
|----------|--------|----------|
| WhaileStaking | Deployado | 0x185e4A233ADb8410bfF6Da49e7d530FdcaB12484 |
| LiquidityMining | Deployado | 0x0621034418586565a1029d81766bc1f59a995b60 |
| WhaileLending | NÃO DEPLOYADO | - |

**Ação Recomendada:** 
- Farming: Precisa criar pools no LiquidityMining
- Lending: Precisa criar e deployar contrato WhaileLending

---

## UX Quando Funcionalidade Não Está Disponível On-Chain

Em vez de mostrar dados mockados, mostrar estado claro:

```typescript
// Farming sem pools configurados
<Card className="p-8 text-center">
  <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
  <h3 className="text-xl font-bold mb-2">Farming em Preparação</h3>
  <p className="text-muted-foreground mb-4">
    Os pools de farming serão ativados em breve. 
    Por enquanto, você pode usar o Staking para ganhar rewards.
  </p>
  <Button onClick={() => navigate('/earn?tab=staking')}>
    Ir para Staking
  </Button>
</Card>
```

---

## Checklist de Validação Final

Após implementação, verificar:

1. **Trade (/trade)**
   - Swap funciona com saldo real
   - Liquidity mostra pools on-chain
   - Market mostra dados de mercado

2. **Earn (/earn)**
   - Staking conecta ao WhaileStaking (0x185e4A...)
   - Farming mostra estado apropriado (pools ou "em preparação")
   - Rewards lê do contrato real

3. **Borrow (/lending)**
   - Mostra estado claro (sem contrato deployado)
   - Não mostra dados mockados

4. **Insurance (/defi-insurance)**
   - Funciona com cálculos (pode ser off-chain por design)

5. **Navegação**
   - Header não tem Analytics
   - Carrossel leva para páginas funcionais
   - Wallet conectada é refletida em todas as páginas

---

## Resultado Esperado

Após as correções:

1. **Zero dados mockados visíveis** - Usuário vê apenas o que existe on-chain
2. **Estado claro** - Se algo não está disponível, mensagem clara
3. **Consistência de wallet** - Mesmo saldo em todas as páginas
4. **Navegação limpa** - Sem Analytics, rotas funcionais
5. **Non-custodial** - Todas operações assinam via wallet conectada

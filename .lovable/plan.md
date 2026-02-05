
# Guia Completo: Navegação, Pool e Tokens

## Resumo do Problema

Você está na página `/deposit` (depósito de fiat), mas para criar pools e adicionar liquidez precisa acessar a página **`/dex`** (Decentralized Exchange).

---

## Passo 1: Acessar a DEX

### Como chegar à página DEX

**Opção A - Pela URL diretamente:**
Digite na barra de endereços: `/dex`

**Opção B - Pelo Menu:**
Na página principal, procure por um botão ou link chamado "DEX" ou "Exchange"

### O que você verá na DEX

Quando acessar `/dex`, verá uma barra com **5 abas**:
- **Swap** - Trocar tokens
- **Liquidity** - Criar pools e adicionar liquidez (é aqui que você precisa ir!)
- **Farming** - Staking de LP tokens
- **Governance** - Votação
- **Analytics** - Estatísticas

---

## Passo 2: Obter ETH Sepolia e WHAI Tokens

### Qual wallet usar?

**Recomendação: MetaMask** (para facilitar o processo inicial)

Motivo: Os faucets de Sepolia funcionam melhor com MetaMask, e você pode depois transferir para a wallet WhAiLe se preferir.

### Como obter ETH Sepolia (gratuito para testes)

| Faucet | Link | Requisitos |
|--------|------|------------|
| Alchemy Sepolia | https://sepoliafaucet.com | Conta Alchemy gratuita |
| Infura Sepolia | https://www.infura.io/faucet/sepolia | Conta Infura gratuita |
| Google Cloud Faucet | https://cloud.google.com/application/web3/faucet/ethereum/sepolia | Conta Google |

**Passos:**
1. Abra MetaMask
2. Selecione a rede "Sepolia" (se não tiver, adicione manualmente ou vá em Configurações > Redes)
3. Copie seu endereço MetaMask
4. Vá para um dos faucets acima
5. Cole seu endereço e solicite ETH
6. Aguarde alguns minutos - você receberá 0.1-0.5 ETH Sepolia

### Como obter WHAI Tokens

O token WHAI já está deployado na Sepolia: `0x814cba55bcC89E95505fbC81E6a3F417135051D2`

**Opções para obter WHAI:**

1. **Se você é o owner do contrato:** Você já deve ter o supply inicial de 100M WHAI
2. **Transferir de outra wallet:** Se você fez o deploy, o WHAI está no endereço que deployou
3. **Adicionar token ao MetaMask:** Import Token > Cole o endereço acima

---

## Passo 3: Criar Pool WETH/WHAI (na aba Liquidity)

### Pré-requisitos
- ETH Sepolia na wallet (mínimo 0.02 ETH para pool + gas)
- WHAI tokens na wallet (mínimo 100 WHAI)
- Wallet conectada ao app

### Interface na aba Liquidity

Quando acessar `/dex` e clicar na aba **Liquidity**, você verá:

```
┌─────────────────────────────────────────────────┐
│  Pool WETH/WHAI                       [Status]  │
├─────────────────────────────────────────────────┤
│  Status: Pool não criado                        │
│  Total de pools: 0                              │
│                                                 │
│  [🔵 Criar Pool WETH/WHAI]                      │
└─────────────────────────────────────────────────┘
```

**Ação:** Clique no botão azul "Criar Pool WETH/WHAI"

Isso vai:
1. Chamar o WhaileFactory no Sepolia
2. Criar o par WETH/WHAI
3. Mostrar o endereço do pool criado

---

## Passo 4: Adicionar Liquidez Inicial

Após criar o pool, a interface vai mostrar campos para adicionar liquidez:

```
┌─────────────────────────────────────────────────┐
│  Pool WETH/WHAI                        [Ativo]  │
├─────────────────────────────────────────────────┤
│  Status: ✓ Pool Ativo                           │
│  Endereço: 0x...                                │
│  Reserva WETH: 0.000000 WETH                    │
│  Reserva WHAI: 0.00 WHAI                        │
│─────────────────────────────────────────────────│
│  Adicionar Liquidez                             │
│                                                 │
│  ETH (será convertido para WETH):               │
│  [ 0.01 ]                                       │
│                                                 │
│  WHAI:                                          │
│  [ 100 ]                                        │
│                                                 │
│  [💧 Adicionar Liquidez]                        │
└─────────────────────────────────────────────────┘
```

**Ação:**
1. Digite a quantidade de ETH (ex: `0.01`)
2. Digite a quantidade de WHAI (ex: `100`)
3. Clique em "Adicionar Liquidez"
4. Confirme a transação no MetaMask (2 transações: approve + add)

---

## Passo 5: Atualizar Endereço do Staking

Você informou que já fez o deploy do WhaileStaking:
**Endereço:** `0x185e4A233ADb8410bfF6Da49e7d530FdcaB12484`

### Alteração necessária

Arquivo: `src/config/contractAddresses.ts`

Atualizar a linha do Sepolia (chainId 11155111):

```typescript
// De:
WhaileStaking: '',

// Para:
WhaileStaking: '0x185e4A233ADb8410bfF6Da49e7d530FdcaB12484',
```

---

## Resumo Visual do Fluxo

```
┌────────────────────────────────────────────────────────────────────┐
│                         FLUXO COMPLETO                             │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│   1. OBTER TOKENS                                                  │
│   ┌──────────────────┐     ┌──────────────────┐                    │
│   │  Faucet Sepolia  │ ──▶ │  MetaMask        │                    │
│   │  (ETH grátis)    │     │  +0.1 ETH        │                    │
│   └──────────────────┘     └──────────────────┘                    │
│                                                                    │
│   2. ACESSAR DEX                                                   │
│   ┌──────────────────┐     ┌──────────────────┐                    │
│   │  Navegar para    │ ──▶ │  /dex            │                    │
│   │  /dex            │     │  Aba: Liquidity  │                    │
│   └──────────────────┘     └──────────────────┘                    │
│                                                                    │
│   3. CRIAR POOL                                                    │
│   ┌──────────────────┐     ┌──────────────────┐                    │
│   │  Botão: Criar    │ ──▶ │  Pool WETH/WHAI  │                    │
│   │  Pool WETH/WHAI  │     │  criado on-chain │                    │
│   └──────────────────┘     └──────────────────┘                    │
│                                                                    │
│   4. ADICIONAR LIQUIDEZ                                            │
│   ┌──────────────────┐     ┌──────────────────┐                    │
│   │  0.01 ETH        │ ──▶ │  Pool funded     │                    │
│   │  100 WHAI        │     │  Swaps habilitados│                   │
│   └──────────────────┘     └──────────────────┘                    │
│                                                                    │
│   5. TESTAR SWAP                                                   │
│   ┌──────────────────┐     ┌──────────────────┐                    │
│   │  DEX > Swap      │ ──▶ │  ETH ↔ WHAI      │                    │
│   │  ETH → WHAI      │     │  funcionando!    │                    │
│   └──────────────────┘     └──────────────────┘                    │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

---

## Checklist de Ações

| # | Ação | Status |
|---|------|--------|
| 1 | Navegar para `/dex` | Pendente |
| 2 | Obter ETH Sepolia via faucet | Pendente |
| 3 | Verificar WHAI na MetaMask | Pendente |
| 4 | Clicar aba "Liquidity" | Pendente |
| 5 | Criar Pool WETH/WHAI | Pendente |
| 6 | Adicionar liquidez inicial | Pendente |
| 7 | Testar swap ETH → WHAI | Pendente |
| 8 | Atualizar WhaileStaking address | A implementar |

---

## Seção Técnica

### Contratos na Sepolia

| Contrato | Endereço |
|----------|----------|
| WhaileToken (WHAI) | `0x814cba55bcC89E95505fbC81E6a3F417135051D2` |
| WhaileFactory | `0xB8EC493f762b214fB4d2f9c2Ccd34a26B46cb96a` |
| WhaileRouter | `0x22D82bE7D99Fad3E8BAfD3a06b8b6ea34a4d053c` |
| WETH (Sepolia) | `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14` |
| LiquidityMining | `0x0621034418586565a1029d81766bc1f59a995b60` |
| WhaileStaking | `0x185e4A233ADb8410bfF6Da49e7d530FdcaB12484` ← NOVO |

### Alteração de Código Necessária

Arquivo `src/config/contractAddresses.ts`, linha 29-35:

```typescript
// Sepolia Testnet
11155111: {
  WhaileToken: '0x814cba55bcC89E95505fbC81E6a3F417135051D2',
  WhaileFactory: '0xB8EC493f762b214fB4d2f9c2Ccd34a26B46cb96a',
  WhaileRouter: '0x22D82bE7D99Fad3E8BAfD3a06b8b6ea34a4d053c',
  WETH: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14',
  LiquidityMining: '0x0621034418586565a1029d81766bc1f59a995b60',
  WhaileStaking: '0x185e4A233ADb8410bfF6Da49e7d530FdcaB12484', // ADICIONAR
  WhaileGovernor: '',
  WhaileTimelock: ''
},
```


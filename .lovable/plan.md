

# Plano: Ativar TODAS as operações on-chain no Alfred

## Resumo

Atualmente o `useAlfredOperationExecutor` só executa **swap**. As operações de staking, farming, liquidez, renda real (USDY), emprestar (lending) e pegar emprestado (borrow) retornam erro "não disponível". Vamos conectar cada uma à sua respectiva função on-chain real.

## Operações a ativar

| Operação | Serviço existente | Função a chamar |
|---|---|---|
| **Staking** | `classicStaking` / `jitoStaking` | `.deposit(connection, signTx, wallet, amount)` |
| **Farming** | `meteoraLiquidity` (addLiquidity) | `addLiquidity(signTx, wallet, poolKey, amountA, amountB)` |
| **Liquidez** | `meteoraLiquidity` (addLiquidityToPool) | `addLiquidityToPool(signTx, wallet, poolKey, amountA, amountB)` |
| **Renda Real** | `jupiterService` (swap USDC→USDY) | Jupiter swap igual ao swap normal |
| **Emprestar** | `kaminoLending` | `buildKaminoDepositTx` + sign + send |
| **Pegar Emprestado** | `kaminoLending` | `buildKaminoBorrowTx` (se existir) ou mensagem para usar tela dedicada |

## Desafio técnico principal

Staking e Farming usam **legacy `Transaction`** (não `VersionedTransaction`). O executor atual só tem `signVersionedTransaction`. Precisamos usar o `signTransaction` do `useUnifiedWallet` para operações legacy.

## Passos de implementação

### Passo 1 — Expandir `useAlfredOperationExecutor`

Adicionar ao hook:
- Import de `signTransaction` do `useUnifiedWallet` (legacy Transaction signer)
- Import dos serviços: `classicStaking`, `jitoStaking`, `addLiquidity`, `addLiquidityToPool`, `buildKaminoDepositTx`, `sendKaminoTransaction`
- Criar `Connection` com RPC_URL

### Passo 2 — Implementar `executeStaking`

```text
1. Extrair tipo (classic/premium) dos dados — default: classic
2. Extrair amount dos detalhes
3. Chamar classicStaking.deposit() ou jitoStaking.deposit()
4. Salvar depósito no Supabase (staking_deposits)
5. Retornar txSignature
```

### Passo 3 — Implementar `executeFarming` e `executeLiquidez`

```text
1. Extrair poolKey dos detalhes (ex: "SOL/USDT")
2. Extrair amountA e amountB — se só 1 valor, dividir 50/50
3. Chamar addLiquidity() para farming ou addLiquidityToPool() para liquidez
4. Salvar em farming_deposits (com prefixo 'liq-' para liquidez)
5. Retornar txHash
```

### Passo 4 — Implementar `executeRendaReal`

```text
1. Se token alvo = USDY → swap USDC→USDY via Jupiter (mesmo fluxo de swap)
2. Se token alvo = KAMINO → chamar buildKaminoDepositTx + sign + send
3. Salvar em rwa_investments
4. Retornar txSignature
```

### Passo 5 — Implementar `executeEmprestar` (Lending)

```text
1. Extrair asset e amount
2. Chamar buildKaminoDepositTx (Kamino lending = deposit USDC)
3. Sign + send
4. Retornar txSignature
```

### Passo 6 — `executePegarEmprestado` (Borrow)

Como borrow é um fluxo de 2 etapas (colateral + empréstimo) e mais complexo, vamos retornar uma mensagem direcionando para a tela dedicada por enquanto — mas com um texto amigável.

### Passo 7 — Conectar switch/case no `execute()`

Substituir os TODOs no switch por chamadas reais:
- `staking` → `executeStaking(data)`
- `farming` → `executeFarming(data)`
- `liquidez` → `executeLiquidez(data)`
- `renda_real` → `executeRendaReal(data)`
- `emprestar` → `executeEmprestar(data)`
- `pegar_emprestado` → mensagem amigável

### Passo 8 — Registrar Whaile Fee por operação

- Swap/Borrow: 0.1% do valor
- Staking/Farming/Liquidez/Renda Real/Lending: 5% do rendimento (apenas no resgate, não no depósito) — por ora, registrar fee = 0 no depósito e aplicar no futuro no resgate

## Arquivos alterados

1. **`src/hooks/useAlfredOperationExecutor.ts`** — adicionar 5 novas funções de execução + imports dos serviços reais

## Limitações conhecidas

- **Pegar Emprestado**: fluxo de 2 etapas complexo, direciona para tela dedicada
- **Farming/Liquidez**: precisa que o Alfred forneça o poolKey correto no JSON (ex: "SOL/USDT")
- **Whaile Fee sobre rendimento**: só será aplicada no momento do resgate, não no depósito




# Plano: Preparar plataforma para teste com dinheiro real

## Problema Crítico Identificado

**O Alfred confirma operações mas NÃO executa nada on-chain.** Quando o usuário confirma no modal, o sistema apenas mostra um "extrato" de sucesso sem executar nenhuma transação real na Solana. Isso é o problema mais grave.

## O que funciona hoje (pronto para teste)

1. **Swap via tela de Trading** — a `TradingConfirmationDialog` chama `executeJupiterSwap()` que realmente executa o swap via Jupiter V6, assina a transação com Privy e envia para a Solana. Inclui taxa Whaile.
2. **Staking via tela de Staking** — `useSolanaStaking` chama `classicStaking.deposit()` / `jitoStaking.deposit()` que faz depósito real via SolBlaze/Jito.
3. **Renda Real (USDY)** — modais `InvestUSDYModal` / `RedeemUSDYModal` usam `useJupiterSwap` para swap real USDC→USDY.
4. **Transfer SOL** — funciona via `solanaTransferService`.
5. **Assinatura de transações** — `signTransaction.ts` funciona com Privy embedded wallet e wallets externas.

## O que NÃO funciona (precisa corrigir)

### 1. Alfred: Confirmação não executa operação on-chain
- `confirmOperation()` em `useAlfredChat.ts` só adiciona mensagem de extrato ao chat
- Não chama `jupiterService.executeSwap()` para swaps
- Não chama `classicStaking.deposit()` para staking
- Não chama nenhuma função de farming/lending/borrowing
- **Solução**: Integrar execução real no fluxo de confirmação do Alfred, conectando cada tipo de operação à sua respectiva função on-chain

### 2. Alfred: Dados do JSON insuficientes para execução
- O JSON retornado pelo Gemini tem `fromToken`, `toToken`, `fromAmount` mas não tem mint addresses
- Precisa mapear symbols para mints e chamar Jupiter quote + swap reais
- **Solução**: Ao confirmar, usar os dados do JSON para chamar `jupiterService.getQuote()` → `jupiterService.executeSwap()`

### 3. Whaile Fee no swap via Alfred
- A taxa Whaile é cobrada no TradingConfirmationDialog mas não no fluxo Alfred
- **Solução**: Adicionar cobrança de taxa Whaile antes da execução do swap no Alfred

## Passos de Implementação

### Passo 1 — Criar hook `useAlfredOperationExecutor`
Novo hook que recebe `ConfirmationData` e executa a operação real:
- **swap**: buscar quote Jupiter → assinar → enviar → cobrar taxa Whaile
- **staking**: chamar `classicStaking.deposit()` ou `jitoStaking.deposit()`
- **farming/liquidez**: chamar deposito Meteora real
- **emprestar/pegar_emprestado**: chamar Kamino/Marginfi real
- Retornar `{ success, txHash, error }`

### Passo 2 — Conectar executor ao fluxo de confirmação
- No `AlfredChat.tsx`, ao confirmar:
  1. Mostrar estado "Processando..." (loading)
  2. Chamar executor com dados da confirmação
  3. Se sucesso: mostrar extrato com txHash real + link Solscan
  4. Se erro: mostrar mensagem de erro amigável
  5. Nunca mostrar extrato de sucesso se a transação falhou

### Passo 3 — Melhorar extrato com dados reais
- Incluir txHash no extrato: "🔗 Ver no Solscan: [link]"
- Usar valores reais retornados pela Jupiter (não estimativas do Gemini)
- Mostrar fee real cobrada

### Passo 4 — Validações de segurança
- Verificar saldo antes de executar (SOL suficiente para gas + operação)
- Timeout de 60s para transações
- Não permitir duplo-clique no botão confirmar
- Se transação falhar, permitir retry

## Detalhes Técnicos

```text
Fluxo atual (BROKEN):
  User → Alfred → JSON → Modal → Confirmar → Extrato fake ❌

Fluxo corrigido:
  User → Alfred → JSON → Modal → Confirmar
    → Loading state
    → Jupiter getQuote(from, to, amount)
    → signTransaction(tx, wallets)
    → sendRawTransaction
    → confirmTransaction
    → Whaile fee (best-effort)
    → Save to Supabase
    → Extrato REAL com txHash ✅
```

### Arquivos a criar/editar:
1. **Criar** `src/hooks/useAlfredOperationExecutor.ts` — executor central
2. **Editar** `src/hooks/useAlfredChat.ts` — conectar executor ao confirmOperation
3. **Editar** `src/components/alfred/AlfredChat.tsx` — adicionar loading state no confirm
4. **Editar** `src/components/alfred/AlfredConfirmationModal.tsx` — desabilitar botão durante execução

## Escopo deste plano
- Foco em **swap** como primeira operação funcional (mais usada e mais fácil de testar)
- Staking e outras operações ficam como próximo passo após validar swap
- Não altera nada no system prompt do Alfred nem na UI de trading existente


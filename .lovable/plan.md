

# Plano: Corrigir 3 problemas do Alfred + Atualização automática do portfolio

## Problema 1: Modal do Alfred mostra "Processando" direto em swaps sequenciais

**Causa**: O `isExecuting` do `useAlfredOperationExecutor` usa guard `if (isExecuting) return { success: false, error: 'Operação já em andamento' }` (linha 335). Quando o segundo swap chega, `isExecuting` ainda é `true` do anterior, então retorna erro imediatamente. Mas o modal já abre com `isExecuting=true` porque o estado persiste entre operações.

Além disso, o `confirmationData` não é limpo antes de setar os novos dados, então o modal reaparece com o estado anterior de `isExecuting`.

**Solução**:
- Em `useAlfredChat.ts`: ao receber novo `confirmationData` via `setConfirmationData`, garantir que o executor `isExecuting` está limpo
- Em `useAlfredOperationExecutor.ts`: resetar `isExecuting` para `false` no início de `execute` ao invés de bloquear, ou usar um ref para evitar corrida de estado
- Em `AlfredChat.tsx`: antes de `handleConfirm`, verificar se `isExecuting` é falso; o modal deve sempre mostrar botão "Confirmar" ao abrir pela primeira vez

## Problema 2: Alfred mostra "Operação cancelada" mesmo com swap bem-sucedido

**Causa**: O fluxo em `AlfredChat.tsx` linha 72-81 chama `confirmOperation(result)` que passa o `executionResult` para `useAlfredChat`. Olhando `confirmOperation` (linha 317-364), ele verifica `executionResult.success` e gera o extrato correto. Mas o problema é que quando o executor retorna `{ success: false, error: 'Operação já em andamento' }` (do guard mencionado acima), isso é tratado como falha. Além disso, se o usuário clica no X do modal ou fecha sem esperar, `cancelOperation` é chamado diretamente.

Mas o usuário diz que mesmo quando funciona, vem "cancelada". Isso indica que `cancelOperation` está sendo ativada indevidamente — provavelmente pelo `onOpenChange` do Dialog (linha 62 do modal: `!open && onCancel()`). Quando o modal fecha após a execução, o Dialog dispara `onOpenChange(false)`, que chama `onCancel` = `cancelOperation`, sobrescrevendo o extrato correto.

**Solução**:
- Em `AlfredConfirmationModal.tsx`: não chamar `onCancel` no `onOpenChange` se `isExecuting` for true ou se a operação já completou
- Em `AlfredChat.tsx`: garantir que `confirmOperation` é chamado **antes** do modal fechar, e que o dismiss do modal após sucesso não dispare `cancelOperation`
- Separar a lógica: após `confirmOperation(result)`, chamar `dismissConfirmation()` ao invés de deixar o Dialog fechar sozinho

## Problema 3: Portfolio não atualiza automaticamente após swap

**Causa**: O evento `portfolio-updated` está sendo disparado (tanto no Alfred executor quanto no Quick Trade). O `useOnchainAssets` escuta esse evento e chama `refreshBalance()` (com refreshes escalonados). A função `refreshBalance` = `fetchBalances` faz chamadas RPC reais.

O problema é que `fetchBalances` usa `getBalance` e `getTokenAccountsByOwner` diretamente no RPC. Após um swap, o Solana pode demorar 1-2 slots (~400-800ms) para refletir o novo saldo. Os refreshes escalonados (0s, 2s, 5s, 10s) deveriam cobrir isso. Porém, o `useMemo` em `useOnchainAssets` depende de `[isConnected, walletAddress, solBalance, tokens, prices]` — se `solBalance` e `tokens` mudam no contexto, os assets recalculam automaticamente.

O problema real pode ser que `tokens` (array) cria nova referência mas com mesmo conteúdo, fazendo o React não re-renderizar. Ou que `fetchBalances` está sendo throttled pelo `isLoadingBalance` guard.

**Solução**:
- Garantir que `fetchBalances` sempre executa mesmo se `isLoadingBalance` é true (remover guard ou usar flag separada para evitar UI flicker)
- Adicionar um `forceUpdate` key/counter nos componentes de portfolio que incrementa com eventos
- Opção mais simples: usar um `refreshKey` state no `UnifiedWalletContext` que incrementa em cada `fetchBalances` completo, forçando recálculo

## Arquivos a editar

1. **`src/components/alfred/AlfredConfirmationModal.tsx`** — Corrigir `onOpenChange` para não chamar `onCancel` após execução
2. **`src/components/alfred/AlfredChat.tsx`** — Usar `dismissConfirmation` após sucesso, garantir que modal não dispara cancel indevido
3. **`src/hooks/useAlfredOperationExecutor.ts`** — Resetar `isExecuting` no início de cada nova execução para evitar bloqueio em sequência
4. **`src/hooks/useAlfredChat.ts`** — Ajustar `confirmOperation` para chamar dismiss internamente
5. **`src/contexts/UnifiedWalletContext.tsx`** — Adicionar `refreshKey` counter e remover guard de `isLoadingBalance` no `fetchBalances`
6. **`src/hooks/useOnchainAssets.ts`** — Usar `refreshKey` do contexto como dependência do `useMemo` para forçar recálculo

## Sequência

1. Corrigir modal do Alfred (onOpenChange + isExecuting) — resolve problema 1 e 2
2. Corrigir executor (reset isExecuting) — resolve problema 1
3. Corrigir refresh do portfolio (refreshKey) — resolve problema 3


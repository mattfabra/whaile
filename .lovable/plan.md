
## Diagnóstico — onde está o estado compartilhado

Investiguei os arquivos do fluxo Alfred. Existem **dois pontos de estado compartilhado** entre operações:

### 1. `isExecuting` em `useAlfredOperationExecutor.ts` (linha 97)
- É um único `useState` no hook. O `execute()` faz `setIsExecuting(true)` no início e `setIsExecuting(false)` no `finally` (linhas 797 e 833) — isso já existe e funciona.
- **Mas**: a promise de `execute()` só resolve depois da **confirmação completa** da tx (Jupiter faz polling de até 60s). Se o usuário pede outra operação enquanto a primeira ainda está confirmando em background, o `isExecuting` permanece `true`. Quando o novo `AlfredConfirmationModal` da op 2 monta, ele lê esse flag e — passados os 300ms do `readyToTrack` (linha 50 do modal) — mostra "Processando..." direto, com o botão desabilitado, sem o usuário ter clicado em nada. **Esse é o bug do modal travado.**

### 2. `progressToastId` em `HomeAlfredChat.handleConfirm` (linha 135)
- É local por chamada, então em teoria não vaza. Mas o ciclo é frágil:
  - `handleSignatureSent` chama `txToast.start(...)` e guarda o id.
  - Se o `execute()` der throw em uma path não prevista (ou se o `confirmOperation()` lançar), a função sai sem chamar `txToast.confirm/fail/dismiss` no toast aberto → toast "Enviando à rede Solana..." fica preso para sempre (duration: Infinity, linha 14 de `useTransactionToast.ts`).
  - Não há bloco `try/finally` em volta de `execute() + confirmOperation()` para garantir o dismiss.

Mesmo `AlfredChat` (rodapé das outras telas) tem o mesmo padrão — mesma fragilidade.

## Correção (apenas estado/limpeza, sem mexer em lógica de assinatura/envio)

### A. `HomeAlfredChat.tsx` → blindar `handleConfirm` com `try/finally`

Envolver o corpo de `handleConfirm` em `try/finally`. No `finally`:
- Se `progressToastId` foi criado e nenhum `confirm/fail` rodou (rastrear com flag local `toastResolved = false`), chamar `txToast.dismiss(progressToastId)`.
- Garantir que `dismissConfirmation()` foi chamado (idempotente).

Ajuste mínimo, ~10 linhas. Mesma alteração precisa ser replicada em `src/components/alfred/AlfredChat.tsx` (mesmo `handleConfirm`).

### B. `useAlfredOperationExecutor.ts` → liberar `isExecuting` assim que a assinatura for enviada (não esperar confirmação)

A flag `isExecuting` só serve para o modal mostrar "Processando" enquanto a Privy abre e enquanto a tx aguarda assinatura. Depois da assinatura enviada, o usuário já pode iniciar outra operação — a confirmação on-chain segue em background. Atualmente o `setIsExecuting(false)` só roda quando a promise inteira resolve.

Mudança:
- Adicionar um segundo estado `isAwaitingSignature` (ou reaproveitar `isExecuting` mudando a semântica).
- Setar `false` no callback `onSignatureSent` (que já existe e é chamado por swap e staking) — não esperar `finally`.
- Manter `setIsExecuting(false)` no `finally` como segurança (idempotente).

Resultado: ao iniciar a op 2, `isExecuting` já é `false` → o novo modal abre limpo, com "Confirmar" habilitado.

### C. `AlfredConfirmationModal.tsx` → reset defensivo extra

O modal já tem o guard `readyToTrack` de 300ms (linhas 47-54). Vou estender o reset para também limpar `hasCompleted` e `timeoutReached` quando `data.id` muda — isso já existe (linha 49). **Nenhuma mudança necessária aqui** se A+B forem aplicadas, mas vou aumentar o guard de 300 → 500ms só como margem extra contra race conditions.

## Arquivos a tocar

1. `src/components/home/HomeAlfredChat.tsx` — `handleConfirm` com `try/finally` + flag `toastResolved`.
2. `src/components/alfred/AlfredChat.tsx` — mesma correção no `handleConfirm`.
3. `src/hooks/useAlfredOperationExecutor.ts` — chamar `setIsExecuting(false)` dentro do `onSignatureSent` callback (no `executeSwap` e `executeStaking`); manter `finally` como rede de segurança.
4. (Opcional) `src/components/alfred/AlfredConfirmationModal.tsx` — guard 300→500ms.

## O que NÃO muda

- Nenhuma lógica de Jupiter, staking, liquidez, Privy, assinatura, RPC, ou envio de transação.
- Nenhuma alteração nas DB writes, eventos `portfolio-updated`, ou no fluxo de `confirmOperation`/`cancelOperation`.
- Nenhum componente fora do escopo Alfred.

## Resposta direta às suas perguntas

- **Onde está o estado compartilhado?** Em dois lugares: `isExecuting` (hook executor) e o ciclo do `progressToastId` no `handleConfirm` (componente do chat).
- **Por que o `finally` não limpa tudo?** O `finally` do executor só roda quando a confirmação on-chain termina (até 60s depois) — não quando a assinatura é enviada. E o `handleConfirm` do chat **não tem** `finally` em volta do toast, então qualquer throw inesperado deixa o toast preso.

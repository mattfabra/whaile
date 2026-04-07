Plano para fazer o swap funcionar de verdade

Diagnóstico confirmado

- O alerta de `aria-hidden` não é a causa principal do swap falhar. Ele indica conflito de foco entre modais, mas o erro que quebra a operação é outro.
- A causa principal do fracasso do swap no Quick Trade e no Alfred é a assinatura estar usando a carteira errada ou um endereço não autorizado.
- O console confirma isso:
  - `A carteira selecionada não autorizou esse endereço para assinatura`
  - antes disso, também apareceu erro vindo de extensão Solana, o que mostra fallback indevido para wallet externa
- Hoje o código ainda tem dois problemas estruturais:

1. Seleção de carteira inconsistente

- `src/services/solana/signTransaction.ts` tenta resolver a wallet certa por endereço, mas ainda pode cair em `window.solana` quando não acha match exato.
- Se a transação foi montada para o endereço da Whaile Wallet (Privy), mas o fallback cai numa extensão, a assinatura falha.
- Se a wallet ativa for externa, o `UnifiedWalletContext` ainda pode priorizar a wallet Privy como `resolvedAddress`, gerando mismatch entre pagador da transação e wallet que assina.

2. Alfred ainda tem caminho legado divergente

- `src/hooks/useAlfredOperationExecutor.ts` ainda contém `createLegacyTransactionSigner()` com lógica própria, diferente do assinador central.
- Isso mantém comportamento inconsistente entre swap, staking, farming e demais fluxos.

3. Fluxo de modal/foco conflitando com modal da wallet

- O Quick Trade abre um `Dialog` e dentro dele outro `Dialog` (`SwapDialog` -> `TradingConfirmationDialog`).
- O Alfred também abre `Dialog` próprio.
- Quando o modal da wallet tenta abrir por cima, o Radix aplica `aria-hidden` no dialog anterior e o foco fica preso no elemento escondido.
- Isso não explica sozinho o erro de autorização, mas aumenta a chance de o prompt da wallet não aparecer corretamente ou parecer “travado”.

O que precisa ser corrigido

1. Tornar a identidade de carteira única e confiável

- Corrigir `src/contexts/UnifiedWalletContext.tsx` para refletir de verdade qual carteira está ativa:
  - separar claramente `privyAddress` e `externalAccount`
  - definir `walletAddress/address` com base na carteira efetivamente selecionada
  - respeitar a política de exclusão mútua já esperada no projeto
- Hoje o contexto expõe `isExternalConnected: false` fixo e `walletType: authenticated ? 'whaile' : null`, o que é incorreto para produção com wallet externa conectada.

2. Remover fallback inseguro para `window.solana` quando houver endereço-alvo Privy

- Em `src/services/solana/signTransaction.ts`:
  - se existir `preferredAddress` e nenhuma wallet Privy/Privy-standard corresponder, não deve cair silenciosamente em `window.solana`
  - deve falhar com erro explícito de mismatch de identidade
- Adicionar regra:
  - só usar `window.solana` se o endereço ativo da sessão for realmente o da wallet externa
  - nunca usar extensão como fallback “genérico” para transação da Whaile Wallet

3. Padronizar toda assinatura no helper central

- Refatorar `src/hooks/useAlfredOperationExecutor.ts` para parar de usar `createLegacyTransactionSigner()` manual.
- Todo fluxo deve usar apenas:
  - `signVersionedTransaction(...)`
  - `signLegacyTransaction(...)`
- Isso unifica swap, transferências e operações do Alfred sob a mesma regra de seleção de wallet.

4. Passar explicitamente o endereço correto em todos os fluxos

- Revisar todos os pontos que chamam assinatura para garantir `preferredAddress`:
  - `TradingConfirmationDialog.tsx`
  - `useJupiterSwap.ts`
  - `useAlfredOperationExecutor.ts`
  - `whaileFeeService.ts`
  - `solanaTransferService.ts`
  - outros fluxos Solana que hoje chamam `signVersionedTransaction(tx, wallets as any[])` sem endereço
- Sem isso, o helper tenta adivinhar a wallet a partir do payer, o que fica frágil em ambiente com múltiplas wallets.

5. Corrigir o fluxo de taxa Whaile para não atrapalhar depuração

- A taxa hoje é “best effort”, mas ainda tenta assinar antes do swap principal.
- Para estabilizar o swap:
  - manter a taxa como não-bloqueante
  - mover a tentativa de cobrança para depois da confirmação do swap, ou isolar melhor o erro visualmente
- Isso reduz ruído e evita parecer que o swap travou por causa da taxa.

6. Corrigir os modais para permitir autorização da wallet

- Evitar dialog aninhado competindo com o modal da wallet.
- Ajustar:
  - `TradingConfirmationDialog.tsx`
  - `AlfredConfirmationModal.tsx`
  - possivelmente `SwapDialog.tsx`
- Mudanças planejadas:
  - adicionar `DialogDescription` para remover warning do Alfred
  - ao clicar em confirmar, desfocar o botão ativo antes da assinatura
  - desabilitar/relaxar trap de foco durante a etapa de assinatura ou fechar o modal de confirmação antes de abrir o prompt da wallet e reabrir estado de progresso depois
- Objetivo: o modal do Privy/wallet conseguir assumir foco sem conflito com Radix.

7. Melhorar timeout e mensagens

- Hoje o Quick Trade entra em “Processando” até bater timeout visual.
- Ajustar para:
  - mostrar etapa atual: obtendo transação, solicitando assinatura, enviando, confirmando
  - se a assinatura não abrir ou falhar, encerrar imediatamente com mensagem clara
- Isso evita falso “travamento”.

Arquivos principais a alterar

- `src/contexts/UnifiedWalletContext.tsx`
- `src/services/solana/signTransaction.ts`
- `src/hooks/useAlfredOperationExecutor.ts`
- `src/components/trading/quick-trade/TradingConfirmationDialog.tsx`
- `src/components/alfred/AlfredConfirmationModal.tsx`
- `src/components/trading/SwapDialog.tsx`
- `src/services/solana/whaileFeeService.ts`
- `src/services/solana/solanaTransferService.ts`
- possivelmente outros fluxos Solana que ainda assinam sem `preferredAddress`

Resultado esperado

- Quick Trade: ao confirmar swap, a wallet correta é chamada, a assinatura abre, a transação envia e confirma
- Alfred: ao confirmar, não fica em “processando” infinito e o erro de autorização some
- Envio de SOL: volta a assinar com a carteira correta
- Warnings de dialog/foco deixam de interferir na UX
- Se houver mismatch de wallet, o usuário recebe erro claro em vez de fallback errado

Detalhes técnicos

- O alerta `Blocked aria-hidden...` é um problema de acessibilidade/foco, não a causa raiz da rejeição de assinatura.
- A causa raiz mais forte no código atual é:
  - contexto de wallet não representa corretamente wallet ativa
  - helper ainda permite fallback indevido
  - Alfred ainda usa um caminho legado de assinatura
- O erro do console bate exatamente com isso: a transação foi montada para um endereço, mas a carteira invocada não autorizou esse endereço específico.

Sequência de implementação

1. Corrigir `UnifiedWalletContext` para identidade ativa real
2. Endurecer `signTransaction.ts` contra fallback errado
3. Remover lógica legada de assinatura do Alfred
4. Passar `preferredAddress` explicitamente em todos os fluxos Solana
5. Ajustar modais/foco para o prompt da wallet
6. Refinar timeout/status do Quick Trade e Alfred
7. Validar Quick Trade + Alfred + envio de SOL com Whaile Wallet e com wallet externa

Validação final

- Teste 1: Quick Trade SOL -> USDT com Whaile Wallet
- Teste 2: Alfred “swap de 0.02 SOL para USDT”
- Teste 3: envio de SOL pela My Wallet
- Teste 4: repetir com wallet externa conectada
- Teste 5: garantir que nunca mistura endereço Privy com extensão  
  
  
  
LOVABLE, apareceu isso no console:   
solana.js:13 [PHANTOM] Failed to send message to service worker. Retrying... Error: Extension context invalidated.  
    at t (contentScript.js:1:100738)

  |        |                  |        |                                                                                                                                                                |
  | ------ | ---------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | &nbsp; | (anonymous)      | @      | solana.js:13                                                                                                                                                   |
  | &nbsp; | **setTimeout**   | &nbsp; | &nbsp;                                                                                                                                                         |
  | &nbsp; | postMessage      | @      | solana.js:13                                                                                                                                                   |
  | &nbsp; | #r               | @      | solana.js:13                                                                                                                                                   |
  | &nbsp; | send             | @      | solana.js:13                                                                                                                                                   |
  | &nbsp; | #n               | @      | solana.js:13                                                                                                                                                   |
  | &nbsp; | **await in #n**  | &nbsp; | &nbsp;                                                                                                                                                         |
  | &nbsp; | signTransaction  | @      | solana.js:13                                                                                                                                                   |
  | &nbsp; | a$e              | @      | index-4cDjFuGu.js:808                                                                                                                                          |
  | &nbsp; | V1               | @      | index-4cDjFuGu.js:808                                                                                                                                          |
  | &nbsp; | ATn              | @      | index-4cDjFuGu.js:1239                                                                                                                                         |
  | &nbsp; | **await in ATn** | &nbsp; | &nbsp;                                                                                                                                                         |
  | &nbsp; | C                | @      | index-4cDjFuGu.js:1239                                                                                                                                         |
  | &nbsp; | CXe              | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | SXe              | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | kXe              | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | oce              | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | S4e              | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | (anonymous)      | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | ZQ               | @      | index-4cDjFuGu.js:41                                                                                                                                           |
  | &nbsp; | Y5e              | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | rj               | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | EQ               | @      | index-4cDjFuGu.js:38                                                                                                                                           |
  | &nbsp; | WXe              | @      | index-4cDjFuGu.js:38 e tambem: ncaught (in promise) Error: Extension context invalidated. at jr (contentScript.js:1:100498) at t (contentScript.js:1:100845) |

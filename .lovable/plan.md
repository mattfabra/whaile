## Plano de correção do swap intermitente

### Objetivo
Garantir que cada swap use uma transação fresca, envie de forma observável, confirme com timeout e sempre limpe estados/toasts ao terminar, sem deixar o usuário em “processando” infinito.

### Correções propostas

1. **Reconstruir a transação Jupiter com blockhash fresco por tentativa**
   - Em `src/services/solana/jupiterService.ts`, antes de assinar/enviar, buscar `getLatestBlockhash('confirmed')` em toda execução.
   - Atualizar a `VersionedTransaction` recebida do Jupiter com esse blockhash fresco antes da assinatura.
   - Usar esse mesmo `{ blockhash, lastValidBlockHeight }` na confirmação.
   - Não cachear blockhash em nenhuma variável persistente.

2. **Proteger assinatura, envio e confirmação separadamente**
   - Separar logs e `try/catch` para:
     - build da transação via proxy;
     - assinatura Privy;
     - `sendRawTransaction`;
     - confirmação.
   - Se `sendRawTransaction` falhar após assinatura, retornar erro claro ao chamador em vez de cair silenciosamente.
   - Mapear erros comuns para PT-BR: blockhash expirado, slippage, saldo insuficiente, RPC indisponível, transação já processada/cancelada.

3. **Confirmar com timeout real de 30s**
   - Substituir o polling de até 60s por `confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed')` protegido por `withTimeout(..., 30000)`.
   - Se der timeout, checar `getSignatureStatuses` uma última vez:
     - confirmado/finalizado: sucesso;
     - erro on-chain: erro claro;
     - sem confirmação: retornar erro “não confirmada em 30s” com hash para Solscan, sem travar UI.

4. **Garantir reset completo de estado no hook de swap**
   - Em `src/hooks/useJupiterSwap.ts`, usar `validateSignReady` antes de iniciar.
   - Adicionar `executionIdRef` para impedir que uma operação antiga sobrescreva estado da operação atual.
   - No `finally`, sempre resetar `isExecuting` para a operação vigente.
   - Em `clearQuote`, limpar também timers/intervalos de refresh relacionados à cotação.

5. **Corrigir toast preso no modal de confirmação**
   - Em `src/components/trading/quick-trade/TradingConfirmationDialog.tsx`, manter um marcador `toastResolved`.
   - Ao sucesso ou erro, atualizar o toast existente com `confirm`/`fail`.
   - No `finally`, só chamar `dismiss` se o toast ainda não tiver sido resolvido; hoje ele é descartado mesmo depois de `success`, o que pode causar comportamento inconsistente.
   - Bloquear duplo clique enquanto `isExecuting` estiver ativo.

6. **Aplicar remount limpo também no `SwapDialog` fora do QuickTrade**
   - Em `src/components/trading/SwapDialog.tsx`, adicionar `tradeKey` como no `QuickTrade`, garantindo que operações sequenciais abertas por outros pontos também recebam um `TradingConfirmationDialog` novo.

### Resultado esperado
- Cada swap usa blockhash novo.
- Assinatura Privy concluída sem envio não fica silenciosa: mostra erro.
- Confirmação nunca trava indefinidamente.
- Toast “Enviando à rede Solana” sempre vira sucesso/erro ou é descartado.
- Primeira, segunda e terceira tentativa funcionam sem recarregar a página.
# Ajustes Kamino e simplificação da liquidez (manual e chat)

Os motores de transação (`meteoraZapIn.ts`, `kaminoKtx.ts`, montagem e assinatura) não mudam. As moedas de pagamento aceitas em cada pool continuam as mesmas.

## 1. Depósito de SOL no Emprestar (Kamino)
- O botão "Usar máximo" deixa 0,03 SOL livres (hoje deixa 0,01) e mostra no máximo 4 casas decimais, sem números como 0,12396814200000002.
- Nova mensagem quando o saldo de SOL for menor que o depósito + 0,028 SOL: "Saldo insuficiente para depósito e taxas. É necessário manter ao menos 0,03 SOL livre para caução e taxas na rede Solana." Ela substitui as duas mensagens atuais, que mostram a soma do depósito com a caução.
- A janela de confirmação do Whaile no chat usa a mesma regra para depósitos de SOL no Emprestar.
- Hoje, quem já tem conta no Kamino precisa deixar só 0,004 SOL livre. A especificação pede 0,028 SOL para todos, então o mínimo sobe para quem já tem conta.

## 2. Resgate no Emprestar (USDT/SOL)
- Quando o protocolo responder "zero" só por atraso, a leitura da posição é refeita do zero, sem dados guardados. Se ainda vier zero, mas a sua posição registrada tiver saldo maior que zero, o resgate não é cancelado.
- Nesse caso, o pedido de resgate é montado com o saldo registrado. Se o protocolo recusar, aparece uma mensagem de erro clara e nada sai da carteira.
- Se a taxa de rendimento da Whaile falhar por falta de SOL, o erro é ignorado e o resgate segue. O resgate nunca trava por causa da taxa.
- Vale para o resgate pela tela e pelo chat, que usam o mesmo caminho.

## 3. Janelas de liquidez (tela e chat)
- Saem: o bloco "Como o seu depósito será dividido" e os avisos sobre reserva de rede.
- Continua: a faixa de preço automática ("Padrão"), sem precisar configurar nada.
- Mínimos novos, sempre na moeda de pagamento:
  - SOL: 0,06 SOL.
  - USDC/USDT: 10 e pelo menos 0,04 SOL livres para assinar.
  - Abaixo do mínimo, o botão fica desligado com o aviso "Valor mínimo: 0,06 SOL" ou "Valor mínimo: 10 USDC/USDT".
  - Esses mínimos substituem os mínimos atuais em reais.
- Resumo do pedido: só Valor a investir, Pool de destino, Rendimento estimado (APY) e o botão "Confirmar depósito".

## Detalhes técnicos
- `KaminoLendingTab.tsx`: o "Usar máximo" passa a calcular `Math.max(0, b - 0.03).toFixed(4)` e a validação vira `solBalance < amount + 0.028`. O `sendWhaileFeeSOL` do resgate fica dentro de try/catch que não bloqueia.
- `AlfredConfirmationModal.tsx` recebe a mesma checagem para `lending` com SOL.
- `kaminoWithdrawAll.ts`:
  - Quando `before <= 0` e existir `params.recordedAmount > 0`, chama `invalidateKaminoObligation` e lê de novo.
  - Se continuar zerado, segue com `withdrawOnce(..., 'all')`. O retorno de erro antigo só vale sem saldo registrado.
  - Quem chama passa a enviar `position.totalDeposited`.
- `LiquidityZapInDialog.tsx` e `AlfredLiquidityDialog.tsx`: removem as seções de divisão e reserva, trocam as regras `LIQUIDITY_MIN_HARD_BRL` pelos mínimos por moeda (com checagem de SOL livre para stables) e enxugam o resumo. A seleção de moeda por pool e as chamadas de execução ficam como estão.

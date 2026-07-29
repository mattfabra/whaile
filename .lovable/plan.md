## Objetivo

Implementar limites mínimos para adicionar liquidez no Meteora, com mensagens diretas, amigáveis e sem jargões, explicando o porquê dos custos fixos.

## Regras de valor

- **Abaixo de R$ 80** → bloqueio duro (botão "Confirmar depósito" desabilitado).
- **Entre R$ 80 e R$ 150** → aviso amarelo, mas usuário pode prosseguir.
- **Acima de R$ 150** → fluxo normal, sem avisos.

Constantes centralizadas em `src/services/solana/meteoraZapIn.ts` (ex.: `LIQUIDITY_MIN_HARD_BRL = 80`, `LIQUIDITY_MIN_RECOMMENDED_BRL = 150`).

## Mudanças no modal (`src/components/earn/LiquidityZapInDialog.tsx`)

- Remover/substituir o texto confuso "Disponível para depósito: ~R$ X (após reserva de rede)" quando o saldo é insuficiente para cobrir os custos fixos.
- Novo bloco explicativo (sempre visível, discreto), com linguagem simples:
  > "Adicionar liquidez tem um custo fixo de aproximadamente **R$ 70** (aluguel da posição na rede + taxas), independente do valor investido. Por isso recomendamos começar com pelo menos **R$ 150** — abaixo disso, os custos comem boa parte do investimento."
- Estados do botão "Confirmar depósito":
  - Valor < R$ 80 → desabilitado, com legenda vermelha: *"Valor muito baixo. O custo fixo (~R$ 70) seria maior que o próprio depósito. Mínimo: R$ 80."*
  - Valor R$ 80–150 → habilitado, com aviso amarelo: *"Nesse valor, os custos fixos representam uma fatia grande do seu depósito. Recomendamos R$ 150 ou mais para o investimento fazer mais sentido."*
  - Valor ≥ R$ 150 → sem aviso.
- Se o saldo em SOL do usuário não cobrir R$ 80 + reserva de rede → botão desabilitado com mensagem: *"Saldo em SOL insuficiente para abrir uma posição de liquidez. Você precisa de pelo menos ~R$ X em SOL."*

## Mudanças no Alfred (`supabase/functions/alfred-chat/index.ts`)

Adicionar ao system prompt uma regra clara sobre liquidez:

- Quando o usuário pedir para adicionar liquidez com valor < R$ 80 → **não abrir o modal**, responder de forma amigável explicando o custo fixo e sugerindo outro produto (staking/dólar rendendo/ouro) que aceita valores menores.
- Quando pedir com valor entre R$ 80 e R$ 150 → abrir o modal normalmente, mas avisar antes: *"Posso abrir, mas quero te contar antes: liquidez tem um custo fixo de ~R$ 70 na rede. Com R$ X, uma boa parte vai pra esse custo. A partir de R$ 150 o investimento rende melhor. Quer seguir mesmo assim ou prefere outro valor?"*
- Quando pedir ≥ R$ 150 → fluxo normal.

Tom: humano, direto, sem termos como "rent", "slippage", "aluguel de conta on-chain". Usar "custo fixo da rede", "taxa de abertura da posição".

## Detalhes técnicos

- Constantes exportadas de `meteoraZapIn.ts`:
  - `LIQUIDITY_MIN_HARD_BRL = 80`
  - `LIQUIDITY_MIN_RECOMMENDED_BRL = 150`
  - `LIQUIDITY_FIXED_COST_BRL_ESTIMATE = 70` (derivado de ~0.07 SOL × cotação atual — pode ser calculado dinamicamente usando `solPriceBRL`).
- `LiquidityZapInDialog.tsx` consome essas constantes + `solPriceBRL` para calcular o custo fixo em BRL em tempo real e exibir a mensagem correta.
- Alfred recebe os mesmos limites via system prompt (hardcoded no texto, já que raramente mudarão).

## Fora de escopo

- Não alterar o cálculo real de `LIQUIDITY_SOL_TOTAL_RESERVE` nem a lógica de execução do zap-in.
- Não mexer em outros produtos (staking, RWA, lending).

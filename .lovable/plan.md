## Diagnóstico

Hoje o fluxo de liquidez pelo Alfred **já é** zap-in por padrão — o prompt (`supabase/functions/alfred-chat/index.ts`, linhas 462–482) diz que o usuário só pode pagar com SOL/USDC/USDT e emite o JSON `{operation:"liquidez", sourceToken, amountToken}` que abre o `LiquidityZapInDialog`.

Dois problemas causaram a experiência ruim que você viu:

1. **Escape hatch legada (linha 482)**: "Se o usuário fornecer explicitamente as duas quantidades (ex: `1 SOL e 100 USDC`), inclua `amountA` e `amountB` — o sistema usará o caminho legado sem swap." Isso confunde o modelo e abre uma segunda rota que não é mais suportada de fato no front (não há handler para `amountA/amountB`).
2. **Falta de regra "não perguntar de novo"**: quando você disse "pagar com 10 reais de sol" o Alfred tinha tudo (par + sourceToken + valor) e ainda perguntou 3 vezes "confirma?" antes de emitir o JSON. O prompt não tem uma cláusula explícita de "assim que tiver par + sourceToken + valor → emita o JSON, sem perguntas extras".

Do lado manual, a tela de Earn já usa exclusivamente o `LiquidityZapInDialog` (o `AddLiquidityDialog` em `src/components/dex/` é da página DEX antiga EVM, não é chamado pelo Earn Solana).

## O que fazer

Editar apenas o system prompt do Alfred em `supabase/functions/alfred-chat/index.ts` (bloco LIQUIDEZ, ~linhas 462–488):

1. **Remover a linha 482** (escape hatch de `amountA/amountB`). Zap-in vira o único caminho.
2. **Reforçar no topo do bloco LIQUIDEZ**: "Toda liquidez é feita via zap-in (1 assinatura). O usuário escolhe UM token de pagamento (SOL, USDC ou USDT) e o sistema faz internamente os swaps necessários para os dois lados do par. Nunca peça ao usuário para trazer os dois tokens, nunca fale em 'swap primeiro para depois adicionar', nunca divida manualmente o valor em duas metades."
3. **Adicionar regra anti-repetição**: "Assim que tiver (a) par X/Y, (b) sourceToken em {SOL, USDC, USDT} e (c) valor (em reais, em token, ou 'tudo que tenho'), emita IMEDIATAMENTE o JSON de `confirmation_required`. NÃO peça confirmação em texto antes do JSON. NÃO explique que vai trocar metade. O modal de confirmação é a única etapa de confirmação."
4. **Ajustar a mensagem quando o usuário pede token não suportado** (linha 466) para deixar claro que o swap prévio é feito automaticamente pelo zap-in quando o `sourceToken` é SOL/USDC/USDT — o pedido de swap manual só aparece se o usuário insistir em pagar com BTC/ETH/outro.
5. **Manter a regra do buffer 0.01 SOL** e a validação de saldo intactas.

Nenhuma mudança no front-end é necessária: `LiquidityZapInDialog`, `useMeteoraZapIn` e o roteamento em `AlfredLiquidityDialog` já tratam apenas o payload zap-in (`poolKey + sourceToken + amountToken`).

## Detalhes técnicos

- Arquivo único alterado: `supabase/functions/alfred-chat/index.ts`.
- Deploy: a edge function é re-deployada automaticamente após o edit.
- Sem migração de banco, sem alteração de UI, sem alteração de contratos/hooks.
- Efeito esperado na conversa do exemplo: ao dizer "quero fazer do par SOL/ETH pagando com SOL" + "10 reais", Alfred emite direto o JSON `{operation:"liquidez", poolKey:"SOL/ETH", sourceToken:"SOL", amountToken: 10/preçoSOL, amountBRL:"R$ 10,00"}` e abre o modal. Sem loop de perguntas.

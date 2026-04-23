

## Correção: saldos errados no modal de Liquidez + dropdown "Pagar com" abrindo/fechando

### Problema 1 — Saldos errados

No componente `LiquidityZapInDialog.tsx`, o campo "Saldo" mostra apenas o saldo **da moeda selecionada no momento** (SOL, USDC ou USDT), e ainda aplica regras que confundem o usuário:

- **SOL**: o valor exibido é `(solBalance − 0,085 SOL) × preço SOL × USD/BRL`. Se o usuário tem, por exemplo, 0,088 SOL, ele vê "Saldo: R$ 2,84" mesmo tendo R$ ~80 em SOL na carteira — porque o buffer de rede é subtraído ANTES de mostrar o saldo.
- **USDC/USDT**: o lookup usa `tokens.find(t => t.mint === MINT)` — mas o `tokens` do `UnifiedWalletContext` agrega contas de Token Program **e** Token-2022, e em alguns casos o `symbol` vem do cache Jupiter em vez do mint canônico. Quando há contas duplicadas (ex.: USDC native + USDC bridged), o `find` pega a primeira e ignora o resto, mostrando saldo menor que o real.
- O modal nunca mostra os 3 saldos juntos — o usuário troca de moeda no dropdown só para descobrir quanto tem de cada uma, e o dropdown está quebrado (problema 2), criando a sensação de que "tudo está errado".

### Problema 2 — Dropdown "Pagar com" abre e fecha imediatamente

Os guards atuais em `onPointerDownOutside` / `onInteractOutside` no `DialogContent` **não cobrem todos os casos**: o Radix `Select` dispara `pointerdown` no documento ANTES de o portal renderizar, e em mobile (`viewport 768x754`) o `touchstart` também escapa do guard. Adicionar mais seletores não resolve definitivamente — o componente `Select` em modal tem essa limitação conhecida.

### Solução

#### 1) Substituir o `<Select>` por botões de toggle (3 opções inline, sem portal)

Como existem apenas 3 fontes (`SOL`, `USDC`, `USDT`), trocar o dropdown por uma linha de 3 botões "pílula" usando `ToggleGroup` (já disponível no projeto via shadcn) ou 3 `<Button>` lado a lado. Sem portal, sem `pointerdown` fora do dialog, sem race condition.

Cada botão mostra: símbolo + saldo daquela moeda (em BRL) embaixo. O usuário vê os 3 saldos de uma vez e clica direto no que quer usar.

```text
Pagar com:
[ SOL          ]  [ USDC         ]  [ USDT         ]
  R$ 82,40         R$ 12,34         R$ 0,00
```

#### 2) Corrigir o cálculo de saldo

- **SOL**: mostrar saldo bruto na linha do botão (`solBalance × solUsd × usdBrl`), e exibir o aviso "reservaremos ~0,085 SOL para taxa" apenas como nota abaixo. Não subtrair o buffer do número exibido.
- **USDC/USDT**: somar **todas** as entradas do array `tokens` cujo `mint` bater com o mint canônico — não apenas a primeira. Isso captura corretamente saldos espalhados entre Token Program e Token-2022, ou múltiplas ATAs.
- Internamente, o `sourceBalance` usado para validar `exceedsBalance` continua subtraindo o buffer no caso do SOL — só a UI fica honesta.

#### 3) Remover os guards `onPointerDownOutside` / `onInteractOutside` agora desnecessários

Como o Select sai, os guards anti-fechamento do Dialog viram código morto e podem ser removidos.

### Arquivos alterados

- `src/components/earn/LiquidityZapInDialog.tsx`
  - Trocar `Select`/`SelectContent`/`SelectItem` por 3 botões inline (`ToggleGroup` ou Button group).
  - Mostrar os 3 saldos (BRL) na própria linha de seleção.
  - Remover handlers `onPointerDownOutside` / `onInteractOutside`.
- `src/hooks/useMeteoraZapIn.ts`
  - Trocar `tokens.find(...)` por `tokens.filter(...).reduce((s,t)=>s+t.amount,0)` para USDC e USDT, garantindo soma de múltiplas ATAs.
  - (Sem mudança no `solBalance` — já vem agregado e correto do contexto.)

### Sem alterações

- `UnifiedWalletContext` (saldo on-chain já é lido corretamente).
- Lógica de execução do zap-in (`meteoraZapIn.ts`).
- Withdraw, posições, banco, Alfred, outras abas.
- Modal de farming (mesmo dropdown não existe lá).

### Critério de sucesso

1. Abrir o modal "Depositar em SOL/USDT" mostra os três saldos (SOL, USDC, USDT) já visíveis em BRL, sem precisar abrir nenhum dropdown.
2. Cada saldo bate com o que aparece no Personal Portfolio / wallet on-chain (validar com a aba "Minha Carteira").
3. Trocar entre as 3 moedas é instantâneo, com 1 clique, sem nada fechando.
4. O aviso "reservaremos ~0,085 SOL para taxa" continua aparecendo só quando SOL está selecionado.
5. Depósito segue funcionando normalmente nos 3 modos (pagar com SOL / USDC / USDT).


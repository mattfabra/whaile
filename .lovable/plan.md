## Diagnóstico

Encontrei **dois bugs** que explicam o que você viu:

### 1) Card "Ouro Digital" reaparece após resgate pelo Alfred
Em `src/hooks/rwa/usePaxgGold.ts`, a função `refresh()` decide o saldo assim:
- Se `dbBalance > 0` → usa DB
- **Senão, se `onchainNum > 0` → usa saldo on-chain**
- Senão → cache

Após o resgate, o `withdraw` deleta as linhas no DB e faz `setBalance(0)` + `emitRwaBalanceChanged(..., 0)`. Mas logo em seguida chama `void refresh()`. Como o swap PAXG→USDC frequentemente deixa **poeira on-chain** (dust) por arredondamento, `onchainNum > 0` e o `refresh` **reescreve o saldo** com esse resíduo. Resultado: o card volta a aparecer até você resgatar de novo.

O Ondo (USDY) não sofre disso porque o usuário nunca tem USDY fora do produto e não sobra dust relevante.

### 2) "Posições Ativas" demora para subtrair o ouro
`src/components/earn/Posicoes.tsx` linha 232 calcula:
```
const rwaUsd = ondoDR.balance + kamino.balance + maple.balance + protectedInv.balance;
```
**O `gold.balance` está faltando na soma.** O `refreshAll` também não chama `gold.refresh()`. Ou seja, o ouro nunca é contabilizado nem atualizado no bloco de totais dessa página — o valor só "some" quando o snapshot geral recalcula depois.

## Correções

### `src/hooks/rwa/usePaxgGold.ts` — refresh trata "sem linhas no DB" como zero
Quando `rows.length === 0` (nenhuma posição registrada), a posição do produto é **zero**, independente do saldo on-chain (o resíduo é PAXG pessoal do usuário, não uma posição Whaile).

- Se `onchainErrored` → manter `cached` (evita flicker em falha de RPC).
- Senão, se `rows.length === 0` → `finalBal = 0`, `earningsUsd = 0`, `firstDepositAt = null`, limpar cache e emitir `rwa-balance-changed = 0` (mantém instâncias em sincronia caso algum estado esteja stale).
- Mantém a lógica atual quando existem linhas no DB.

Isso encerra o bug do card renascendo após resgate — e o comportamento fica consistente com Ondo/Maple sem regressão.

### `src/components/earn/Posicoes.tsx` — incluir ouro nos totais e no refresh
- Linha 232: adicionar `+ gold.balance` na soma `rwaUsd`.
- `refreshAll`: adicionar `gold.refresh();`.

## Fora do escopo
- Não mexo em fluxo de assinatura, swap, DB nem no Alfred (tudo funcionando).
- Não altero Ondo/Maple/Protected — a mudança em `usePaxgGold` é isolada.

## Como validar
1. Investir X em Ouro Digital.
2. Resgatar pelo Alfred → card em "Minha Renda Real" some **na hora**.
3. "Posições Ativas" (Resumo Geral em Posições) subtrai o valor do ouro **imediatamente**.
4. Repetir resgatando pela tela — mesmo comportamento.

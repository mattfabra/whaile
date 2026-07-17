## Objetivo

Fazer o valor exibido no `HomeGreeting` (saudação no topo da Home) somar **tudo** que o usuário tem, igual ao card `PortfolioSummary` — hoje ele deixa staking, RWA e lending de fora.

## Diagnóstico

Em `src/components/home/HomeGreeting.tsx`:

```ts
const extraPositionsUsd = (summary?.liquidityCurrentUsd || 0) + (summary?.farmingCurrentUsd || 0);
```

Faltam `stakingCurrentUsd`, `rwaCurrentUsd` e `lendingCurrentUsd`. Em `PortfolioSummary.tsx` (referência correta) já estão todos os cinco somados.

## Mudança

Arquivo único: `src/components/home/HomeGreeting.tsx`

Trocar o cálculo de `extraPositionsUsd` para incluir as cinco categorias, replicando exatamente o que `PortfolioSummary` faz:

```ts
const extraPositionsUsd =
  (summary?.stakingCurrentUsd || 0) +
  (summary?.liquidityCurrentUsd || 0) +
  (summary?.farmingCurrentUsd || 0) +
  (summary?.rwaCurrentUsd || 0) +
  (summary?.lendingCurrentUsd || 0);
```

Isso propaga automaticamente para `portfolioValue` e para o cálculo do "hoje" em BRL (que é derivado de `valueBrl * portfolioChange / 100`).

## Observações (fora deste escopo, para referência futura)

- A **variação percentual** (`portfolioChange`) continua sendo calculada só sobre a variação 24h dos ativos fungíveis; as posições de investimento entram no denominador mas não no numerador, então o % fica diluído. Você optou por não corrigir isso agora.
- Nada mais precisa ser tocado: `PortfolioSummary`, `usePortfolioCalculations` e `usePositionsSnapshot` já estão corretos.

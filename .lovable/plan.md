## Diagnóstico (confirmado)

Os dois lugares mostram bases diferentes:

- **My Wallet**: valoriza o token pela lista de "stablecoins" com preço fixo de US$ 1,00. USDY e syrupUSDC estão nessa lista, mas **não valem US$ 1,00** — no seu caso 4,887 USDC compraram 4,2805 USDY, ou seja ~US$ 1,142 por USDY. Por isso 5,158 USDY aparecem como R$ 26,20 em vez de ~R$ 29,9.
- **Card de Posições**: mostra o **principal investido** vindo do banco (`rwa_investments`): 4,887 + 1,00 = US$ 5,887 → R$ 29,91. Coincidiu com o valor certo por acaso, mas é o valor investido, não o de mercado.

Mesmo problema afeta Crédito Privado Americano (syrupUSDC, preço fixo US$1) e Ouro Digital (PAXG, sem preço na lista → pode aparecer sem valor ou zerado).

## O que vai ser feito

### 1. Preço real para tokens de investimento em My Wallet
- Remover USDY e syrupUSDC da lista de stablecoins de preço fixo.
- Criar um hook (`useRwaTokenPrices`) que lê a cotação real de USDY, syrupUSDC e PAXG via o cache Jupiter já existente (`rwaPriceCache`), com atualização a cada 60s.
- My Wallet passa a calcular `quantidade × cotação real × câmbio`. Enquanto a cotação não chega, mostra skeleton em vez de número errado.
- Manter o rótulo do produto já existente ("Dólar Rendendo", "Crédito Privado Americano", "Ouro Digital") abaixo do símbolo.

### 2. Card de posições passa a mostrar valor de mercado
- Número grande = **valor atual de mercado** (quantidade on-chain × cotação real), o mesmo cálculo da carteira — os dois passam a bater sempre.
- Abaixo, duas linhas claras:
  - `Investido: R$ X`
  - `Vale hoje: R$ Y (+R$ Z / +0,4%)` — em verde quando positivo, neutro/vermelho quando ainda abaixo do investido.
- Some a ambiguidade atual em que "Investido" e o número grande eram a mesma coisa.

### 3. Rendimento mais confiável
- Passar a mostrar **variação real** (valor atual − investido), inclusive quando negativa, em vez de forçar R$ 0,00 com `Math.max(0, ...)`.
- Adicionar nota curta e honesta abaixo do rendimento, quando a variação ainda for ≤ 0:
  > "Inclui o custo de entrada (~1%). O rendimento aparece assim que cobrir esse custo."
- Manter o rendimento acumulado sempre baseado em dados on-chain reais (nada de projeção linear), com o APY ao vivo apenas como referência do produto.
- Aplicar a mesma estrutura (Investido / Vale hoje / variação) em Staking, Renda Real e Ouro, para o usuário ver o mesmo padrão em toda a Whaile.

### 4. Alfred alinhado
- Atualizar o snapshot de posições que o Alfred recebe para usar exatamente o mesmo valor de mercado e a mesma variação, evitando que ele fale números diferentes do que a tela mostra.

## Detalhes técnicos

- `src/hooks/rwa/rwaPriceCache.ts`: já expõe `getRwaTokenUsdRate` e `peekRwaTokenUsdRate` para USDY/SYRUPUSDC/PAXG — vira a fonte única de preço desses tokens.
- Novo `src/hooks/rwa/useRwaTokenPrices.ts` para consumir esse cache em componentes.
- `src/components/wallet/MyWalletPanel.tsx`: tirar USDY/SYRUPUSDC de `STABLE_SYMBOLS`; usar as cotações reais nos cards de token e também no fluxo de envio.
- Hooks `useOndoUsdyDR`, `useMapleSyrup`, `usePaxgGold`: expor `currentValueUsd` (qty on-chain × rate) e `variationUsd` (com sinal) além do `balance` (principal).
- `src/components/earn/Posicoes.tsx`, `src/components/portfolio/RealYieldBlock.tsx`, `src/components/home/HomeActivePositionsCard.tsx` e `src/hooks/positions/usePositionsSnapshot.ts`: usar `currentValueUsd` como valor principal e `balance` como "Investido".
- Sem mudanças de banco de dados; sem mudanças nas operações de depósito/resgate.

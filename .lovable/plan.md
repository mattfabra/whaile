# Rendimentos acumulados — diagnóstico e plano

## O que analisei

Revisei como cada produto calcula o "Rendimento acumulado" exibido nos cards.

| Produto | Onde é calculado | Fonte | Real ou simulado? |
|---|---|---|---|
| **Staking (Clássico bSOL / Premium jitoSOL)** | `useSolanaStaking.ts` linhas 202-204 | `on-chain solEquivalent − dbPrincipal` usando cotação LST↔SOL do RPC | ✅ **Real** — reflete a valorização on-chain do LST |
| **Liquidez (Meteora DLMM)** | `usePositionsSnapshot.ts` linhas 128-129 | Fees `feeA/feeB` lidas do SDK Meteora on-chain | ✅ **Real** — vem direto da posição on-chain |
| **Lending (Kamino USDT / SOL)** | `LendingBorrowPositionCards.tsx` linha 48 | `depositedAmount × APY × diasDesdeDeposito / 365` | ❌ **Simulado** — APY constante × tempo, ignora a taxa real |
| **Borrow (juros do empréstimo)** | mesmo arquivo linha 139 | mesma fórmula linear | ❌ **Simulado** |
| **Renda Real — Dólar Rendendo (Ondo USDY)** | `Posicoes.tsx` linha 532 | `balance × APY / 365 × dias` | ❌ **Simulado** — USDY faz rebase on-chain, dá pra ler o real |
| **Renda Real — Renda Fixa Americana (Maple syrupUSDC)** | mesma linha 532 | idem | ❌ **Simulado** — syrupUSDC tem exchange-rate crescente, dá pra ler |
| **Renda Real — Investimento Protegido** | idem | idem | ❌ **Simulado** |

**Conclusão:** Staking e Liquidez já mostram rendimento **real** (on-chain). Lending e Renda Real mostram uma **projeção linear** baseada num APY fixo × dias — o número não representa o que a posição realmente acumulou, é uma estimativa visual.

## O que proponho fazer

Trocar a estimativa linear pelo rendimento real, sem mudar layout dos cards.

### 1. Renda Real — Dólar Rendendo (Ondo USDY)
- USDY é um token que **faz rebase pra cima** (o preço em USD cresce).
- Em `useOndoUsdyDR.ts`, além do `dbBalance` (principal), expor `onchainUsdValue` calculando `usdyOnchain × precoUsdyUsd` (via Jupiter USDY→USDC, que já usamos no resgate).
- Adicionar `earnings = max(0, onchainUsdValue − dbPrincipal)` no retorno do hook.

### 2. Renda Real — Renda Fixa Americana (Maple syrupUSDC)
- Mesmo padrão: syrupUSDC também aprecia. Em `useMapleSyrup.ts`, expor `earnings` calculado a partir do valor on-chain em USDC (Jupiter syrupUSDC→USDC).

### 3. Renda Real — Investimento Protegido
- É agregação dos dois anteriores. Somar os `earnings` reais das duas pernas em vez de recalcular por APY × tempo.

### 4. Card visual da Renda Real (`Posicoes.tsx` linhas 528-551) e `RealYieldBlock`
- Trocar `yieldUsd = balance × apy/365 × days` por `hook.earnings` real.
- Manter a linha "X dias" apenas como referência de tempo, mas sem multiplicar.

### 5. Lending Kamino (`LendingBorrowPositionCards.tsx`)
- Substituir a fórmula linear pelo delta real: `earnings = valorAtualOnchain − principalDB`.
- O valor atual on-chain já vem do Kamino em `useKaminoLendingPositions.ts` (`d.amount` é o saldo com juros). Basta passar `principalDB` pro card e calcular a diferença lá dentro.
- Juros do borrow: mesmo tratamento — usar o `debt` on-chain retornado pelo Kamino menos o `borrowedAmount` original registrado no DB.

### 6. Não mexer
- `useSolanaStaking` e liquidez Meteora já estão corretos — deixar como estão.

## Bordas / cuidados

- **Slippage no depósito RWA:** o principal em DB é o valor que o usuário pediu (ex: 10 USDC), mas on-chain pode ter recebido 9.98 USDY em valor. No começo o `earnings` pode ficar levemente negativo por 1-2 dias até o rebase compensar. Solução: `Math.max(0, delta)` (igual staking faz hoje). Fica em 0 até virar positivo — honesto e não confunde.
- **Preço USDY/syrupUSDC:** vou cachear a cotação Jupiter por ~60s pra não bater na API a cada render.
- **Fallback:** se a cotação Jupiter falhar, mantém `earnings = 0` (nunca mostra estimativa fake).

## Resumo da mudança percebida pelo usuário

- Hoje: "Rendimento acumulado" nos cards de Lending e Renda Real **sempre cresce** com o tempo, mesmo que on-chain nada tenha acontecido.
- Depois: mostra o **ganho real** medido pela diferença entre o valor atual on-chain e o principal que ele investiu. Fica 0 no primeiro dia e sobe conforme o USDY/syrupUSDC/reserva Kamino realmente rende.

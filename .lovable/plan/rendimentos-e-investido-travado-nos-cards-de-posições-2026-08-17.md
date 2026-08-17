# Rendimentos e "Investido" travado nos cards de posições

Duas correções, só de exibição. Nenhuma operação (tela ou Alfred) é alterada.

## 1. Liquidez: o R$ 55,12 e o +R$ 1,20 não se somam hoje

Hoje o card mostra:
- Número grande = **valor de mercado dos tokens na pool** (R$ 55,12)
- Linha de rendimento = **taxas acumuladas ainda não coletadas** (+R$ 1,20)

As taxas ficam fora do valor grande, então parece que o rendimento sumiu. O total real da sua posição é R$ 56,32.

Correção:
- Número grande passa a ser **Vale hoje = tokens na pool + taxas acumuladas**.
- Abaixo: `Investido: R$ 55,00` (valor congelado do aporte) e `Rendimento: +R$ 1,20 (+2,18%)`.
- Mesma conta no card da Home e no modal de resgate, para os três lugares baterem.

## 2. "Investido" oscilando (staking, e prevenção nos demais)

Verificado no banco: **nenhuma** linha de `staking_deposits` tem `amount_brl` preenchido (14 clássicas, 10 premium). Sem esse valor, o card cai no caminho "principal em SOL × preço do SOL × câmbio de hoje" — por isso o "Investido" muda de R$ 30,65 para R$ 30,66 entre uma visita e outra.

Correção em três camadas:
1. **Congelar na origem**: garantir que todo novo aporte grave `amount_brl` (staking, liquidez, RWA) — a gravação já existe no código, será validada e corrigida se estiver falhando silenciosamente.
2. **Congelar o que já existe**: novo utilitário de base de custo local (`investedBasis`, no mesmo estilo do `positionFirstSeen`) que, na primeira vez que enxerga a posição sem valor histórico no banco, grava o valor em reais e passa a reutilizá-lo sempre. O "Investido" para de se mexer a partir daí.
3. **Soma parcial**: quando parte das linhas tem `amount_brl` e parte não, somar o que existe e completar o restante pela base congelada, em vez de descartar tudo (comportamento atual do `allHaveBrl`).

Aplicado nos quatro tipos de card: **Liquidez, Staking, Renda Real (RWA) e Empréstimo**.

Efeito colateral esperado e desejado: com o "Investido" fixo, o "Vale hoje" e o percentual passam a refletir só a variação real da posição.

## Detalhes técnicos

- Novo: `src/utils/investedBasis.ts` — `getOrSetInvestedBrl(wallet, key, value)` / `clearInvestedBrl(wallet, key)`, com limpeza no resgate total (mesmos pontos onde `clearFirstSeen` já é chamado).
- `src/hooks/useSolanaStaking.ts`: `getStoredDepositInfo` passa a somar `amount_brl` parcial em vez de exigir todas as linhas; expõe o valor mesmo quando incompleto.
- `src/components/earn/Posicoes.tsx`: `fmtInvested` recebe a base congelada nos cards de staking, liquidez, RWA e empréstimo; card de liquidez passa a exibir `Vale hoje` incluindo taxas e o percentual sobre o investido.
- `src/components/home/HomeActivePositionsCard.tsx` e `src/components/portfolio/LiquidityPositionsBlock.tsx`: mesmo somatório (mercado + taxas) para não divergir da aba Posições.
- `src/components/earn/LiquidityWithdrawDialog.tsx`: linha "Você depositou" usa a mesma base congelada.
- Hooks de RWA (`useOndoUsdyDR`, `useMapleSyrup`, `usePaxgGold`) e `useKaminoLendingPositions`: fallback para a base congelada quando `investedBrl` vier nulo.

Nada de swap, zap-in, staking, resgate, RWA ou lending muda — apenas leitura e formatação.

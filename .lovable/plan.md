## Diagnóstico atual do Farming

O hook `useMeteoraFarming` e o serviço `meteoraFarming.ts` **já funcionam** on-chain (Meteora DLMM, mesma engine da Liquidez). O que está quebrado é a **experiência de usuário**, não a infra.

### O que já está bom
- 3 pools DLMM reais e verificadas (SOL/USDC, SOL/USDT, USDT/USDC).
- `addLiquidity`, `removeLiquidity`, `claimFees`, `getUserPositionValue` funcionando via SDK Meteora.
- Persistência no Supabase (`farming_deposits`).
- **Reinvestimento Automático** (claim fees + re-deposit) implementado e disparado quando o usuário abre o app — esse é o diferencial real do Farming vs. Liquidez.
- Simulação de ganho em BRL no diálogo de depósito.

### Os 4 problemas que travam o público da Whaile
1. **Conceito duplicado**: hoje Farming e Liquidez usam **as mesmas pools DLMM** com a mesma mecânica. O usuário leigo não entende a diferença. A Liquidez ficou ótima porque tem Zap-In (input em BRL → sistema converte). O Farming ainda exige **dois inputs separados** (SOL e USDC), o que é incompreensível para iniciantes.
2. **Sem buffer de SOL** para taxa de rede — diferente da Liquidez que já valida `LIQUIDITY_SOL_BUFFER`.
3. **APY inventado no skeleton** (18.5% / 15.2% / 8.7% hardcoded). Quando o RPC volta com `feeRate * 365` o número muda drasticamente — confunde o usuário.
4. **Sem "Resgate parcial"** — o `withdraw` tira 100% sempre, sem opção de retirar só os juros.

---

## Approach recomendado: posicionar Farming como "Cofres Auto-Compostos"

A diferença conceitual fica:

| Produto | Para quem | Mecânica |
|---|---|---|
| **Liquidez** | Quer ver suas duas moedas trabalhando, controla o resgate | Deposita BRL → vira par → ganha fees, **resgata manualmente** |
| **Farming (novo: "Cofre Automático")** | "Quero deixar rendendo e esquecer" | Deposita BRL → vira par → fees são **reinvestidas sozinhas** toda visita |

Mesma infra técnica, **promessa diferente**. É exatamente o padrão Yearn/Kamino vault vs. LP manual.

### Mudanças propostas

**1. Renomear e reposicionar a UI**
- Aba: "Farming" → "**Cofres Automáticos**" (mantém slug `farming` na rota).
- Subtítulo: "Deposite e esqueça. Seu rendimento é reinvestido sozinho — juros sobre juros."
- Card explicativo destaca o auto-compound como benefício principal e o badge "Reinvestimento ON" sempre visível.

**2. Adotar Zap-In em BRL (igual à Liquidez)**
- Reaproveitar `LiquidityZapInDialog` como base → criar `FarmingZapInDialog`.
- Input único: "Quanto você quer investir? R$ ___".
- Sistema swappa metade via Jupiter para o token correto e deposita o par balanceado.
- Reaproveita `useMeteoraZapIn` que já existe.

**3. Aplicar buffer de SOL**
- Importar `LIQUIDITY_SOL_BUFFER` (ou criar `FARMING_SOL_BUFFER` = 0.02 SOL pela operação dupla swap+deposit).
- Bloquear botão Depositar com aviso quando saldo SOL < buffer (mesmo padrão visual da Liquidez).

**4. APY honesto**
- Remover valores hardcoded do skeleton.
- Mostrar "Calculando rendimento..." até o RPC responder.
- Quando responder: usar fórmula `feeRate × volume_24h / TVL × 365` em vez de `feeRate × 365` (que superestima). Fallback: badge "Rendimento variável" (mesmo padrão da Liquidez).

**5. Resgate flexível**
- No card, dois botões: **"Sacar rendimento"** (só os fees acumulados via `claimFees`) e **"Resgatar tudo"** (atual `removeLiquidity`).
- Reaproveitar `LiquidityWithdrawDialog` para o "Resgatar tudo" — já é polido.

**6. Pool de Cofres diferentes da Liquidez (opcional, fase 2)**
- Para evitar 100% de sobreposição, sugerir que os Cofres usem **bins mais largos** (estratégia `BidAsk` ou `Curve` da SDK Meteora) — mais passivo, menos eficiente em capital, mas adequado pro perfil "deposita e esquece".
- Liquidez continua com `Spot` (concentrada, mais ativa).
- *Decisão técnica encapsulada em `addLiquidity` — fácil de mudar.*

---

## Arquivos a tocar

- `src/components/dex/FarmingPools.tsx` — refazer UI (Zap-In, dois botões de resgate, badge auto-compound, buffer warning).
- `src/components/earn/EarnFarming.tsx` — atualizar título/copy para "Cofres Automáticos".
- `src/components/dex/dialogs/FarmingZapInDialog.tsx` — **novo**, baseado em `LiquidityZapInDialog`.
- `src/hooks/useMeteoraFarming.ts` — adicionar `claimOnly()` (sacar só fees), expor `solBalance` check, remover APYs hardcoded do retorno.
- `src/services/solana/meteoraFarming.ts` — remover APYs fake do skeleton, ajustar cálculo de APY pra usar volume quando disponível, exportar `FARMING_SOL_BUFFER`.
- (opcional fase 2) `src/services/solana/meteoraFarming.ts` — trocar `StrategyType` em `addLiquidity` para `BidAsk`.

## Comportamento final esperado

- Usuário abre "Cofres Automáticos" → vê 3 cofres com APY real ou "Rendimento variável".
- Clica Depositar → dialog pede **só um valor em R$** → confirma.
- Toda vez que abrir o app, o sistema reinveste fees acumuladas automaticamente (já funciona hoje).
- Pode "Sacar rendimento" sem desfazer a posição, ou "Resgatar tudo".
- Se SOL < buffer, vê aviso amigável antes de tentar.

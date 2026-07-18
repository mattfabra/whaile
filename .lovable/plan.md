# Fase 1 — Ouro Digital (PAXG) em Renda Real

Adicionar PAXG (Paxos Gold em Solana via Sunrise DeFi) como um terceiro card em **Renda Real**, replicando exatamente o padrão do Dólar Rendendo (Ondo USDY). Depois disso, partimos para Ações.

## O que vai aparecer para o usuário

Na página **Ganhar → Renda Real**, um novo card ao lado de Dólar Rendendo e Renda Fixa Americana:

- **Título:** Ouro Digital
- **Emoji:** 🥇
- **Descrição:** "Seu dinheiro em PAXG da Paxos — ouro físico tokenizado, com cada token lastreado em uma onça de ouro. Regulado pela NYDFS de Nova York."
- **Perfil:** Reserva de valor
- **Rendimento:** "Acompanha o ouro" (sem APY — ganho vem da valorização)
- **Frequência:** Contínua
- **Moeda:** Ouro (PAXG)

Funciona exatamente igual aos outros dois: botão **Investir agora**, modal com valor em BRL, entrada via zap-in Jupiter (USDC/USDT/SOL → PAXG). Quando tem saldo, aparece bloco "Seu investimento" com quantidade de PAXG e conversão em BRL, e botão **Resgatar** (swap PAXG → USDC via Jupiter). Card de posição no grid "Minhas Posições" com principal, valor atual e ganho/perda vs. principal.

O saldo desaparece/aparece instantaneamente após operação (mesmo pub/sub do `rwaBalanceCache`). PAXG entra em `knownTokens.ts` como `isInvestmentToken: true` — não polui o Personal Portfolio como se fosse token comum.

## Alfred

Alfred passa a conhecer e executar Ouro Digital:

- Frases suportadas: "quero investir X em ouro", "coloca 50 reais em ouro digital", "compra ouro", "resgata meu ouro", "quanto tenho de ouro".
- Executor: nova ação `renda_real_ouro_investir` e `renda_real_ouro_resgatar` no `useAlfredOperationExecutor`, abrindo o mesmo modal do card manual (via evento `alfred-open-rwa` já existente, com novo product key `gold`).
- Contexto: `usePositionsSnapshot` inclui saldo de PAXG e rendimento acumulado no payload enviado ao edge function; o system prompt do `alfred-chat` ganha uma linha no `PRODUCT_KNOWLEDGE` explicando o que é ouro tokenizado em 2-3 frases simples.
- Educação: quando o usuário perguntar "o que é ouro digital", resposta curta (≤6 linhas) no tom concierge já definido.

## Detalhes técnicos

**Mint PAXG em Solana:** validar no build via docs Paxos/Sunrise (fonte: paxos.com/blog/bringing-paxg-to-solana). Se o mint não estiver disponível/liquido no dia da implementação, sinalizo antes de continuar em vez de chutar.

**Preço:** obtido via Jupiter quote (PAXG → USDC), convertido para BRL pela taxa do `useUsdBrlRate`. Não depende de oracle externo.

**Decimais:** PAXG em Solana normalmente segue 8 decimais (a confirmar no mint) — adicionar em `jupiterService.ts` como já foi feito para USDY.

**Arquivos novos:**

- `src/hooks/rwa/usePaxgGold.ts` — clone estrutural de `useOndoUsdyDR.ts` (mesmo shape `UseRwaProduct`: `balance`, `status`, `deposit`, `withdraw`, `refresh`).

**Arquivos alterados:**

- `src/config/knownTokens.ts` — adicionar PAXG com `isInvestmentToken: true`.
- `src/components/earn/rwa/RwaSection.tsx` — importar `usePaxgGold`, novo `ProductKey` `'gold'`, novo `<RwaCard>` com os textos acima, incluir em `openState` e no handler do evento Alfred.
- `src/hooks/positions/usePositionsSnapshot.ts` — incluir PAXG no snapshot (principal em BRL/USDC, valor atual, delta).
- `src/components/earn/positions/*` (grid "Minhas Posições") — renderizar card de PAXG usando mesmo padrão dos outros RWAs.
- `src/hooks/useAlfredOperationExecutor.ts` — novos casos `renda_real_ouro_investir` / `renda_real_ouro_resgatar`.
- `supabase/functions/alfred-chat/index.ts` — atualizar `PRODUCT_KNOWLEDGE` e as regras de execução para reconhecer "ouro"/"ouro digital"/"gold" e emitir o comando correto.
- Um pequeno ajuste em `useOndoUsdyDR.ts` (padrão de cache pub/sub) — só se for necessário generalizar o cache para PAXG; a intenção é reusar o `rwaBalanceCache` existente com uma nova key `gold`.

**Nada de tabela nova.** Reaproveita `rwa_investments` (mesma tabela do Ondo/Maple) com `product = 'gold'`. Se o schema atual restringir valores, adiciono a migration para permitir o novo enum/string; caso contrário, é só usar.

**Buffer SOL:** aplico a reserva padrão de 0,01 SOL quando o pagamento for em SOL — mesmo mecanismo já validado nas outras operações.

**Slippage no resgate:** mesma estratégia do USDY — quote inicial com slippage padrão, fallback com slippage maior se falhar (já implementado em `jupiterService.ts`).

## Ordem de execução

1. Confirmar mint address + decimais do PAXG em Solana (via Sunrise/Paxos) — se não estiver disponível, paro e reporto.
2. Criar `usePaxgGold.ts` e registrar PAXG em `knownTokens.ts` e `jupiterService.ts`.
3. Adicionar card em `RwaSection.tsx` e integrar no grid de posições.
4. Estender `usePositionsSnapshot`, `useAlfredOperationExecutor` e `alfred-chat/index.ts` para Alfred saber operar.
5. Teste manual do fluxo completo: investir 10 BRL em SOL → PAXG, ver card aparecer, resgatar, ver card sumir. Repetir via Alfred.

## Riscos e mitigações

- **Liquidez do PAXG em Solana ainda é jovem (jun/2026):** se o quote Jupiter falhar por profundidade, o modal mostra erro claro em vez de travar. Testarei com valor pequeno primeiro.
- **Se PAXG não estiver mais como SPL token único (fork/wrapper):** interrompo e reporto antes de codar contra endereço errado.
- **Compliance:** Paxos aceita usuários globais para PAXG sem KYC no lado on-chain (secondary market). Sem gate de país nesta fase.

## Fora do escopo desta fase

- Ações tokenizadas (xStocks) — próxima fase, depois que Ouro estiver estável em produção.
- Imóveis — pendente até haver produto viável em Solana.
- Novos filtros/relatórios de portfolio segmentando "commodities" — se quiser, adiciono depois; hoje o Ouro fica agrupado em "Renda Real" como os outros.

Quer que eu já comece pela Fase 1 exatamente assim?
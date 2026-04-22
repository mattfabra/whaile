

## Bug fix: Alfred lendo ativos e staking incorretamente

### Diagnóstico dos 3 bugs

**Bug 1 — Saldos errados ("-0.03 SOL", "$0.00", "0.00%")**
A causa raiz é que o LLM está **alucinando** valores em vez de ler o bloco "ATIVOS DO USUÁRIO" injetado. Isso acontece em duas situações:

- Quando `userAssets` chega vazio/incompleto (ex.: wallet ainda carregando no momento do envio, ou usuário sem `address`), `buildUserAssetsContext` retorna string vazia → o LLM não tem dados → inventa.
- O prompt instrui o modelo a "subtrair 0.01 SOL de fee quando for tudo" (linha 830). O LLM está aplicando essa regra **também ao apenas exibir** os ativos, gerando o valor negativo `-0.03` (saldo real ~0.17 menos algo arbitrário). A regra precisa deixar absolutamente claro que o desconto de fee é **só na hora de calcular um swap "tudo"**, nunca ao listar saldos.

**Bug 2 — Alfred diz que não há staking quando há**
O prompt em duas partes lê fontes diferentes:
- `{userPortfolio}` (linha 34 do prompt) vem de `fetchPortfolio` que consulta a tabela `staking_deposits` no Supabase. Se o staking foi feito on-chain mas não há registro DB (ex.: usuário antigo), retorna "Nenhum investimento ainda".
- O bloco "ATIVOS DO USUÁRIO → POSIÇÕES ATIVAS" vem de `userAssets.positions.staking` (on-chain via `useEarnPositions`).

Quando o usuário pergunta "qual eu tenho?", o LLM olha `{userPortfolio}` (vazio) e responde "portfólio vazio", ignorando a seção "POSIÇÕES ATIVAS" do bloco on-chain. Além disso, a regra de unstaking (linha 328) diz para checar "Portfólio no contexto", mandando o LLM olhar a fonte errada.

**Bug 3 — Cotação desatualizada**
A cotação vem de `https://api.jup.ag/price/v3` (linha 711) sem cache. Se a chamada falhar silenciosamente, `priceMap` fica vazio e todos os valores viram `$0.00`. Hoje **não há fallback** dentro de `buildUserAssetsContext` (diferente de `fetchRealtimePrices` que tem CoinGecko como fallback).

---

### Sobre Jupiter vs CoinGecko (sua pergunta — resposta franca)

**Recomendação: manter Jupiter como primária, mas NÃO remover CoinGecko.** Razões:

- Jupiter Price API v3 **não retorna variação 24h**, só o preço spot. Toda a variação "+1.36% hoje" que o Alfred exibe vem do CoinGecko hoje. Se removermos, perdemos esse dado.
- Jupiter cobre apenas tokens com liquidez no agregador deles. Tokens menos negociados podem retornar nulo — o CoinGecko serve de rede de segurança.
- Jupiter pode ter downtime; sem fallback, o Alfred vai mostrar "$0.00" como aconteceu agora.
- Custo zero: ambas as APIs são gratuitas e públicas.

**Plano**: Jupiter para preço spot (consistente com swap), CoinGecko exclusivamente para variação 24h e como fallback de preço quando Jupiter falhar. Adicionar log de erro explícito quando Jupiter cair, para sabermos quando o fallback foi acionado.

---

### Correções

**1. `supabase/functions/alfred-chat/index.ts` — `buildUserAssetsContext` (linhas 692-798)**

- Adicionar **fallback CoinGecko para preço** dentro do bloco que já está construindo o `priceMap`: para cada mint sem preço Jupiter mas com `cgId` conhecido, buscar do CoinGecko (que já está sendo chamado para variação 24h — aproveita a mesma resposta).
- Adicionar log explícito quando Jupiter retorna sem dados: `console.warn("[alfred-chat] Jupiter price empty for mints:", missingMints)`.
- Garantir que o bloco SEMPRE seja emitido quando `assets` tiver qualquer dado (mesmo só SOL) — hoje já faz isso, mas validar que `solBalance > 0` rende uma linha mesmo se `tokens` for vazio (já está correto, vide linha 750).
- Quando todos os preços falharem, anexar uma linha visível ao bloco: `[AVISO: cotações temporariamente indisponíveis]` — assim o LLM tem instrução para não inventar e dizer "não consegui buscar cotações agora".

**2. `supabase/functions/alfred-chat/index.ts` — Prompt (linhas 800-870, 323-348)**

- Linha 830 (quantificadores relativos): reescrever para deixar absolutamente claro que a subtração de 0.01 SOL é **APENAS** quando o usuário pede um swap/transferência com "tudo", **NUNCA** ao apenas listar/mostrar saldos. Adicionar exemplo negativo: "ERRADO: usuário pergunta 'meus ativos' e você responde 'SOL: 0.16 SOL' (subtraindo 0.01 do real). CERTO: mostrar o saldo bruto exatamente como está no bloco ATIVOS DO USUÁRIO."
- Adicionar regra anti-alucinação no topo do `ASSETS_PROMPT_ADDITION`: "Se o bloco ATIVOS DO USUÁRIO não estiver presente ou estiver vazio, responda 'Estou carregando seus ativos, tenta de novo em 2 segundos' — NUNCA invente saldos, valores em USD ou variações. Se o bloco contém [AVISO: cotações indisponíveis], diga isso ao usuário e mostre só os saldos."
- Linha 328 (unstaking — fonte de posições): trocar "vide 'Portfólio' no contexto" por "vide a seção POSIÇÕES ATIVAS do bloco ATIVOS DO USUÁRIO". Essa é a fonte on-chain real.
- Adicionar regra explícita: "Para detectar staking ativo, SEMPRE consulte POSIÇÕES ATIVAS do bloco ATIVOS DO USUÁRIO (fonte on-chain). Ignore o campo {userPortfolio} (legado, pode estar desatualizado)."
- Adicionar regra para "qual eu tenho?" no contexto de resgate: se há apenas uma posição em POSIÇÕES ATIVAS, responder direto "Você tem [tipo]. Vou resgatar tudo desse, confirma?" — sem perguntar.

**3. `src/hooks/useAlfredChat.ts` (linhas 322-341) — snapshot de ativos**

- Hoje o snapshot é montado em cada `sendMessage`. Se a wallet ainda não terminou de carregar (`isLoadingBalance=true`), `solBalance` pode ser `0` e `tokens=[]`. Adicionar verificação: se `isLoadingBalance` e `address` existe, esperar até 1.5s antes de enviar (ou ao menos sinalizar `userAssets: { loading: true }` no payload).
- Garantir que `earn.stakingPositions` é lido corretamente (já está) — só validar que vem array, não undefined, durante o primeiro render.

**4. Memória (mem://features/alfred-ai/data-source-priority)**

Atualizar para refletir: "Jupiter é primária para preço spot (consistente com swap). CoinGecko é fallback de preço E fonte exclusiva de variação 24h. Nunca remover CoinGecko enquanto Jupiter não expor variação 24h."

---

### Resultado esperado

- "quais ativos eu tenho?" → bloco real com SOL = 0.170691 SOL, valor USD/BRL atualizado, variação 24h. Nunca negativo.
- "quero resgatar meu staking" + uma posição ativa → Alfred confirma direto sem perguntar tipo.
- Se Jupiter cair → CoinGecko cobre. Se ambos caírem → mensagem honesta "cotações indisponíveis", sem inventar $0.00.
- LLM nunca mais subtrai fee na exibição de saldos (só em cálculos de operação).

### Arquivos alterados

1. `supabase/functions/alfred-chat/index.ts` — fallback CoinGecko em `buildUserAssetsContext` + reescrita das regras de quantificadores, anti-alucinação e fonte de staking.
2. `src/hooks/useAlfredChat.ts` — pequena espera/marcação quando wallet ainda carrega.
3. `mem://features/alfred-ai/data-source-priority` — atualizar política Jupiter+CoinGecko.

Sem mudança no banco, sem alteração em outras telas/componentes.


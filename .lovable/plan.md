

## Bug fix: loop infinito "Estou carregando seus ativos"

### Diagnóstico — por que o loop nunca termina

Três causas combinadas:

**1. Bloco "(carteira vazia)" indistinguível de "ainda não carregou"**
Em `supabase/functions/alfred-chat/index.ts:790`, quando `assets.solBalance=0` e `assets.tokens=[]`, o bloco vira:
```
ATIVOS DO USUÁRIO (tempo real on-chain):
(carteira vazia)
TOTAL DO PORTFÓLIO: $0.00 (R$ 0.00)
```
A regra do prompt (linha 830) diz: *"Se o bloco ATIVOS DO USUÁRIO NÃO estiver presente OU estiver **vazio**: responda 'Estou carregando seus ativos, tenta de novo em 2 segundos'"*. O LLM lê "(carteira vazia)" como "vazio" e dispara a frase **a cada tentativa** — virou loop.

**2. A espera de 1.5s no frontend não funciona**
Em `src/hooks/useAlfredChat.ts:309-314`, o `while (isLoadingBalance && ...)` lê uma **closure antiga** de `isLoadingBalance` (capturada quando `sendMessage` foi chamado). React não atualiza a variável dentro do loop — então ou sai imediatamente ou trava o tempo todo, sem nunca enxergar o novo valor.

**3. Sem sinalização de "wallet ausente" vs "wallet vazia de verdade"**
Se `address=null` (Privy ainda resolvendo, ou usuário sem wallet), o snapshot vai com `solBalance=0` e o LLM não tem como distinguir de uma carteira de fato vazia. Não há flag explícita.

---

### Correção

**1. `src/hooks/useAlfredChat.ts` — snapshot honesto + espera funcional**

- Trocar o `while` quebrado (linhas 309-314) por uma espera via **ref viva** que enxerga atualizações:
  - Manter `isLoadingBalanceRef = useRef(isLoadingBalance)` atualizado por `useEffect`.
  - No `sendMessage`, fazer `while (isLoadingBalanceRef.current && Date.now()-start < 5000)` com `setTimeout(100)` — **timeout de 5s** (não 1.5s).
- Adicionar campo `walletStatus` ao `UserAssetsSnapshot`:
  - `"connected"` — `address` existe, `isLoadingBalance=false` → snapshot é a verdade.
  - `"loading"` — `address` existe mas após 5s ainda `isLoadingBalance=true`, OU `address=null` mas usuário autenticado.
  - `"disconnected"` — usuário sem `address` e não autenticado.
- Não enviar `solBalance:0` mascarando "ainda carregando": quando `walletStatus="loading"`, omitir `solBalance` e `tokens` ou enviar `null`, deixando o backend distinguir.

**2. `src/services/alfred/alfredService.ts` — incluir `walletStatus` no tipo `UserAssetsSnapshot`**

Adicionar `walletStatus?: "connected" | "loading" | "disconnected"` no contrato.

**3. `supabase/functions/alfred-chat/index.ts` — distinguir os três estados**

Em `buildUserAssetsContext`:
- `walletStatus === "disconnected"` → bloco: `ATIVOS DO USUÁRIO: [usuário não conectou carteira]`. Prompt instrui Alfred a pedir conexão.
- `walletStatus === "loading"` → bloco: `ATIVOS DO USUÁRIO: [wallet ainda sincronizando — saldos indisponíveis no momento]`. Prompt instrui Alfred a dizer **uma vez** "Os saldos ainda estão sincronizando, me dá uns segundos e pergunta de novo" — sem ficar em loop.
- `walletStatus === "connected"` + `solBalance===0` + `tokens=[]` → bloco normal com `(carteira vazia — nenhum ativo on-chain)`. Esse é o caso real de carteira sem fundos; Alfred deve dizer "Sua carteira está sem ativos no momento. Quer fazer um depósito?" — **nunca mais** "tenta de novo".

Ajustar a regra do prompt (linha 826-870):
- Substituir a regra única "se vazio → tenta de novo" pelas 3 regras específicas acima, ancoradas no marcador entre colchetes.
- Adicionar log explícito da edge function: `console.log("[alfred-chat] walletStatus:", walletStatus, "solBalance:", assets?.solBalance, "tokenCount:", assets?.tokens?.length)` — para diagnosticar futuros problemas.

**4. Logs e observabilidade no frontend**

Em `useAlfredChat.sendMessage`, antes de chamar `streamAlfred`, logar:
```
console.log('[Alfred] Sending snapshot:', { walletStatus, address: address?.slice(0,8), solBalance, tokenCount: tokens.length, isLoadingBalance })
```
Assim conseguimos ver se o problema é wallet não resolvida, RPC lento, ou bug de prompt.

---

### Resultado esperado

| Cenário | Antes | Depois |
|---|---|---|
| Wallet sincronizando (primeiros segundos) | Loop "tenta de novo" infinito | Espera até 5s; se ainda loading, 1 mensagem clara "saldos sincronizando, tenta em alguns segundos" — sem loop |
| Wallet conectada, sem ativos | Loop "tenta de novo" | "Sua carteira está sem ativos. Quer depositar?" |
| Wallet conectada, com ativos | (já funciona) | (mantém) |
| Sem wallet conectada | Loop "tenta de novo" | "Você ainda não conectou uma carteira. Quer conectar?" |

### Arquivos alterados

1. `src/hooks/useAlfredChat.ts` — espera via ref (timeout 5s), cálculo de `walletStatus`, log de snapshot.
2. `src/services/alfred/alfredService.ts` — adicionar `walletStatus` ao tipo `UserAssetsSnapshot`.
3. `supabase/functions/alfred-chat/index.ts` — `buildUserAssetsContext` distingue 3 estados; prompt atualizado com 3 regras específicas; log de diagnóstico.

Sem mudança em outras telas, banco, ou componentes globais.


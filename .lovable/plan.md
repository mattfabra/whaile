

## Correção: Alfred — “Valor inválido para staking” + lixo de JSON na tela

### Diagnóstico (causa raiz)

Dois bugs combinados, ambos no caminho de staking via Alfred:

**1) `extractAmount` não lê o campo `amountSol`.**
O prompt do Alfred padronizou `amountSol` para o **unstaking**, e o LLM passou a usar essa mesma chave também no **staking** (depósito). O `extractAmount` em `src/hooks/useAlfredOperationExecutor.ts` só procura por `fromAmount, de, from, enviado, valor, amount, quantidade, depositado, investido`. Não há `amountSol`, então retorna `0`, e `executeStaking` dispara `"Valor inválido para staking"`.

**2) Vazamento de JSON na bolha do chat (`,"message":"Confira e confirme 👆"}`).**
- `tryParseConfirmation` usa um regex “guloso” que casa o JSON inteiro corretamente para parsear.
- `stripJsonFromText` usa um regex **não-guloso** (`\{[\s\S]*?"type"...[\s\S]*?\}`) que fecha no primeiro `}` que aparece — que costuma ser o fim do objeto interno `details`, deixando a cauda `,"message":"..."}` visível na conversa.
- Pior: como o modelo, em alguns turnos, escreve frases antes do JSON (“Show! Você quer fazer staking de 0.01 SOL...”), o regex de stripping casa um pedaço errado e devolve uma string com sobra do JSON.

**3) Falta de schema explícito de staking no prompt.**
O prompt define schemas explícitos para SWAP e UNSTAKING, mas joga STAKING dentro de “Para OUTROS produtos” com campos genéricos. Isso faz o LLM inventar nomes de campo (`amountSol`, `amountSOL`, `valorSol`, `quantidadeSol`, `amount`), o que combinado com o bug 1 quebra a execução.

### Correções

**A) `src/hooks/useAlfredOperationExecutor.ts` — `extractAmount` mais robusto**
- Adicionar leitura dos campos: `amountSol`, `amountSOL`, `valorSol`, `quantidadeSol`, `solAmount`, `sol`, `value`, `quantity`, `qtd`, `amountA`, `tokenAmount`.
- Antes de desistir, varrer `data.summary` extraindo o primeiro número (suportando vírgula decimal e formatos `0,01 SOL` / `0.01 SOL`).
- Fallback final: aceitar `parseFloat` com `replace(',', '.')` em qualquer string que pareça número.
- Logar `console.log('[Alfred] extractAmount sources:', data.amount, d.amountSol, d.amount, d.valor, data.summary)` para diagnóstico.

**B) `src/hooks/useAlfredChat.ts` — strip e parse de JSON corretos**
- Trocar o regex de `stripJsonFromText` por uma extração baseada em **balanceamento de chaves** (varrer caractere a caractere a partir do primeiro `{` que precede `"type":"confirmation_required|conditional_order|cancel_order|whatsapp_action"`, contando `{` e `}` para encontrar o fechamento real). Remover esse bloco completo do texto.
- Aplicar o mesmo extrator em `tryParseConfirmation` e `tryParseWhatsAppAction` para evitar JSONs cortados.
- Garantir que, depois do strip, espaços/linhas residuais sejam compactadas.

**C) `supabase/functions/alfred-chat/index.ts` — schema explícito de STAKING**
Adicionar bloco dedicado para STAKING (depósito), no mesmo padrão de SWAP/UNSTAKING:
```
Para STAKING (Depósito):
{"type":"confirmation_required","operation":"staking","summary":"Aplicar X SOL no Rendimento Clássico/Premium","details":{"stakingType":"classic|premium","amountSol":"VALOR","whaileFee":"5% sobre o rendimento (cobrado no resgate)","whaileFeeBRL":"R$ 0,00","totalBRL":"R$ VALOR_TOTAL_REAL"},"message":"Confira e confirme 👆"}
```
- Forçar `amountSol` como nome canônico do valor.
- Forçar `stakingType` (`classic` | `premium`) — assim o detector `isPremium` deixa de depender de varrer string.
- Reforçar a regra: “sem texto antes nem depois do JSON quando emitir confirmação”.

**D) Detecção de tipo blindada em `executeStaking`**
- Igual ao `executeUnstaking`: ler `data.details.stakingType` primeiro; só cair no fallback de string match se ausente.
- Inclui sinônimos: `classico`, `clássico`, `solblaze`, `bsol`, `premium`, `jito`, `jitosol`.

### Validação esperada
- “staking no rendimento premium 0.01 sol” → JSON com `amountSol:"0.01"`, `stakingType:"premium"` → executa via `jitoStaking.deposit(..., 0.01)`.
- “staking 0,01 no clássico” → executa via `classicStaking.deposit(..., 0.01)`.
- Bolha do chat exibe somente o resumo limpo, sem `,"message":"..."}` sobrando.
- Unstaking continua funcionando (já lia `amountSol`).

### Arquivos alterados
- `src/hooks/useAlfredOperationExecutor.ts` — `extractAmount` ampliado + detecção de tipo via `stakingType`.
- `src/hooks/useAlfredChat.ts` — extrator de JSON com balanceamento de chaves para `strip`/`parse`.
- `supabase/functions/alfred-chat/index.ts` — schema explícito de STAKING com `amountSol` + `stakingType` e regra anti-prosa.


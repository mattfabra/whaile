

## Resgate de Staking pelo Alfred

Hoje o Alfred só sabe **depositar** em staking. Quando o usuário pede para resgatar, o LLM emite uma `operation` que não existe no executor (`staking_resgate`, `unstake`, etc.) e o front responde "Operação desconhecida". A correção tem duas partes: ensinar o Alfred a emitir o JSON certo, e implementar a execução do resgate no front usando o mesmo serviço já usado pelos cards de Posições.

### O que vai mudar

**1. Ensinar o Alfred a reconhecer pedidos de resgate (`supabase/functions/alfred-chat/index.ts`)**

Adicionar no system prompt:
- Reconhecimento de intenções: "resgatar", "sacar", "tirar", "retirar", "desfazer staking", "unstake", "quero meu SOL de volta", "encerrar rendimento" etc.
- Detecção do tipo: "clássico"/"solblaze"/"bSOL" → `classic`; "premium"/"jito"/"jitoSOL" → `premium`. Se o usuário tem só uma posição ativa, assumir essa; se tem as duas, perguntar qual.
- Detecção do valor: número explícito em SOL, "tudo"/"total"/"100%" → resgate total da posição daquele tipo. Aceitar valores em BRL convertidos para SOL com a cotação atual, igual ao depósito.
- Novo bloco no JSON de confirmação:
  ```
  {"type":"confirmation_required","operation":"unstaking","summary":"Resgatar 0.05 SOL do Rendimento Premium (Jito)","details":{"stakingType":"premium","amountSol":"0.05","fullWithdraw":false,"whaileFee":"0% (sem taxa no resgate)","totalBRL":"R$ X,XX"},"message":"Confira e confirme 👆"}
  ```
- Documentar no prompt que o resgate **não tem taxa Whaile** (a taxa de 5% incide só sobre rendimento, já contabilizada no protocolo) e que é instantâneo.
- Regra: se o usuário não tiver posição ativa daquele tipo, responder direto sem JSON: "Você não tem posição de staking [tipo] ativa."

**2. Implementar `executeUnstaking` em `src/hooks/useAlfredOperationExecutor.ts`**

- Adicionar `case 'unstaking':` no switch principal.
- Função nova `executeUnstaking(data)`:
  - Lê `data.details.stakingType` (`classic` | `premium`); fallback: detectar pelo `summary`/`details` igual ao depósito.
  - Lê `data.details.amountSol` (ou `extractAmount`).
  - Se `fullWithdraw === true` ou valor ausente, consulta `classicStaking.getBalance` / `jitoStaking.getBalance` e usa `solEquivalent` (e passa `tokenBalance` como `tokenAmount` para evitar perda de precisão — exatamente como `StakingPositionCard` faz hoje).
  - Cria `Connection`, monta `versionedSign` com `useSolanaSign` e chama `service.withdraw(connection, signFn, address, amountSol, undefined, tokenAmount)`.
  - Após sucesso: chamar `subtractStoredDeposit(address, type, amountSol)` (mesma função usada pelo hook oficial — exportar/reusar).
  - Disparar `window.dispatchEvent(new CustomEvent('portfolio-updated', { detail: { source: 'alfred-unstaking' } }))` para os cards atualizarem.
  - Retornar `{ success, txSignature, actualOutput: amountSol, outputSymbol: 'SOL' }`.
- Registrar a operação em `transactions` (tipo `unstake` ou `withdraw`) com `metadata.source: 'alfred_chat'` para histórico.

**3. Sem mudanças destrutivas**
- Cards de Posições, fluxo manual de resgate e regra de "preservar último estado válido" continuam intocados.
- Nada muda em `classicStaking.ts` / `jitoStaking.ts` — o `withdraw` deles já está pronto.

### Detalhes técnicos

- O nome de operação usado é **`unstaking`** (consistente com `staking` para depósito). O prompt do Alfred passa a usar exatamente essa string.
- Reuso de `subtractStoredDeposit`: já existe em `src/services/solana/stakingDeposits.ts` (usado por `useSolanaStaking.withdraw`); vamos importar igual.
- Sem taxa Whaile no resgate — coerente com `whaile-fee-policy` (5% só sobre rendimento, cobrada no protocolo via diferença de exchange rate).
- Passar `tokenAmount` = saldo on-chain real (`tokenBalance`) quando for resgate total, evitando o erro de "amount muito pequeno" do Jupiter já tratado em `classicStaking.withdraw`.
- O Alfred deve decidir o tipo automaticamente quando só houver uma posição; o contexto de posições já é injetado no prompt via `userPortfolio` (arquitetura de context injection já existente).

### Fluxos de exemplo após a mudança

- "resgata meu staking premium" → JSON `unstaking` com `stakingType: premium`, `fullWithdraw: true` → modal confirma → executa `jitoStaking.withdraw` com saldo total → card some.
- "saca 0.02 SOL do clássico" → JSON `unstaking` com `stakingType: classic`, `amountSol: 0.02` → executa parcial → card permanece com saldo restante.
- "resgata tudo do staking" (usuário tem só clássico ativo) → Alfred infere tipo, JSON com `classic`/`fullWithdraw` → executa.
- "resgata staking" (usuário tem clássico e premium) → Alfred pergunta qual antes de emitir JSON.

### Arquivos alterados

- `supabase/functions/alfred-chat/index.ts` — adiciona seção de resgate no system prompt e schema JSON da operação `unstaking`.
- `src/hooks/useAlfredOperationExecutor.ts` — adiciona `executeUnstaking` e o `case 'unstaking'` no switch.


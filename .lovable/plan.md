## Plano: Restaurar Kamino como rota do "Dólar Rendendo"

### Objetivo
Voltar o produto "Dólar Rendendo" a usar Kamino Lend (USDC) como protocolo autêntico, com fallback claro caso a reserva esteja capada.

### Passos

1. **Descobrir dinamicamente a reserva USDC ativa no Kamino**
   - Em `supabase/functions/kamino-ktx/index.ts`, remover o pin fixo (`CANONICAL_RESERVE_BY_MINT` para USDC) e, em vez disso, escolher em runtime a reserva USDC do Main Market que:
     - não esteja em `BLOCKED_DEPOSIT_RESERVES`
     - tenha `depositLimit > totalSupply` (capacidade real)
     - tenha maior liquidez entre as elegíveis
   - Cachear a escolha por ~5 min (curto, para reagir quando o cap abrir/fechar).

2. **Pré-validação antes de assinar**
   - Manter a chamada a `/ktx/klend/deposit-instructions` para confirmar que a reserva escolhida não é a bloqueada; se for, tentar a próxima candidata antes de falhar.
   - Só retornar erro `KAMINO_CAPPED` se nenhuma reserva USDC tiver capacidade.

3. **Rota "Dólar Rendendo" volta ao Kamino**
   - Em `src/hooks/rwa/useKaminoUsdc.ts`:
     - Deposit: tentar Kamino primeiro (via `kamino-ktx`).
     - Se a edge function responder `KAMINO_CAPPED` (todas as reservas USDC capadas), mostrar erro claro no toast — sem fallback silencioso para syrupUSDC (assim o usuário nunca mais recebe "Renda Fixa Americana" quando pediu "Dólar Rendendo").
   - Withdraw: continuar suportando tanto posições Kamino quanto posições legadas em syrupUSDC (as que já foram criadas ficam retiráveis pela rota antiga).

4. **Alfred**
   - `useAlfredOperationExecutor` já rotula corretamente como "Dólar Rendendo" e chama `useKaminoUsdc`; ele herda a nova rota automaticamente.

5. **Plano B (se Kamino continuar capado nas duas reservas USDC)**
   - Integrar **Save/Solend Main Pool** ou **MarginFi** como fonte alternativa de rendimento em USDC (yield de lending, mesmo perfil do Kamino).
   - Só executar essa fase se o passo 1–3 mostrar que Kamino não tem capacidade utilizável. Requer nova integração; decido isso depois de validar a nova seleção de reserva.

### Detalhes técnicos
- Reservas USDC conhecidas no Main Market: `D6q6wuQSrifJKZYpR1M8R4YawnLDtDsMmWM1NbBmgJ59` (capada hoje) e `6pazpY4icuXZ5sb2jMWAqdG4TtbUoY1SJ45237Fjht9h` (bloqueada — deposit limit 0). Se o metrics endpoint expuser outras reservas USDC vivas, elas entram automaticamente no seletor.
- Não mexer em UI/layout — só rota on-chain e handler de erro.
- `syrupUSDC` deixa de ser rota de depósito; permanece só para withdraw de posições legadas.

### Fora do escopo
- Rebuild da tab "Emprestar" (Kamino borrow).
- Mudanças de copy/layout na Renda Real.

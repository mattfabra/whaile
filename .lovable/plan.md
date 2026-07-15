## Plano para fazer o Dólar Rendendo funcionar

### Problema
A transação ainda está sendo construída com a reserva Kamino `6pazpY4...`, que está com limite de depósito `0`. Por isso a simulação falha depois da assinatura Privy com `DepositLimitExceeded`.

### O que vou ajustar
1. **Forçar a reserva USDC ativa no edge function**
   - Garantir que todo `deposit` de USDC no `kamino-ktx` use a reserva ativa `D6q6wuQS...`.
   - Evitar que qualquer cache/listagem de reservas substitua essa reserva por `6pazpY4...`.

2. **Validar a transação antes de devolver para o app**
   - Depois que o Kamino montar a transação, checar se ela contém a reserva bloqueada `6pazpY4...`.
   - Se aparecer, abortar no edge function com uma mensagem clara, em vez de deixar o usuário assinar uma transação que vai falhar.

3. **Melhorar a mensagem no app**
   - Traduzir `DepositLimitExceeded`/`0x17ca` para algo claro: “A rota Kamino escolhida está indisponível; tentando usar reserva ativa”.
   - Remover o toast técnico com logs enormes quando possível.

4. **Confirmar posições após sucesso**
   - Manter o insert em `rwa_investments` só depois da transação confirmar.
   - Preservar o refresh dos grids “Posições Ativas” e “Minhas Posições”.

### Arquivos envolvidos
- `supabase/functions/kamino-ktx/index.ts`
- `src/services/solana/kaminoKtx.ts`
- Se necessário, `src/hooks/rwa/useKaminoUsdc.ts` apenas para mensagem/estado de erro.

### Resultado esperado
Depois do ajuste, o Dólar Rendendo manual e via Alfred deve montar a transação usando uma reserva Kamino que aceita depósito, assinar no Privy sem cair em `DepositLimitExceeded`, confirmar on-chain e aparecer nas posições.
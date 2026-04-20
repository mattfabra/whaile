

## Diagnóstico

O card do Clássico (bSOL) some após resgatar o Premium (jito) por causa de uma **leitura on-chain volátil** logo após a transação:

1. Resgatar Premium chama `refreshBalances()` em `useSolanaStaking`.
2. Esse refresh recalcula **os dois** saldos (classic + premium) do zero, em paralelo, via `Math.max(context, rpc)`.
3. Logo após uma tx, o RPC e o `UnifiedWalletContext.tokens` podem responder momentaneamente com `0` para o bSOL (RPC throttling, account ainda atualizando, parser falhando como já vimos com jitoSOL com `1e-9`).
4. Como `setBalances` substitui o estado inteiro, basta **um único** refresh ruim para zerar `classicBalance` e `classicSolEquivalent`.
5. Em `useEarnPositions.stakingPositions`, a condição `classicBalance > EPS || classicSolEquivalent > EPS` falha → card do Clássico desaparece, mesmo sem resgate.

Não é problema do banco (`subtractStoredDeposit('premium')` não toca no clássico). É problema de **leitura on-chain transitória zerando posição ativa**.

## Solução

Tornar a leitura de saldo de staking resiliente a "zero transitório" e isolar o refresh por tipo, para que uma operação no Premium nunca afete o estado renderizado do Clássico.

### 1. Refresh isolado por tipo
Em `useSolanaStaking`:
- Separar `refreshClassic()` e `refreshPremium()` (além do `refreshBalances()` que chama os dois).
- Após `withdraw('premium', …)`, chamar **apenas** `refreshPremium()`. O bSOL não muda numa operação de jito, então não tem motivo de relê-lo.
- Mesma lógica para deposit.

### 2. Anti "zero transitório"
Em cada refresh por tipo:
- Se a nova leitura voltar `0` mas o estado anterior tinha saldo `> EPS`, **fazer uma segunda leitura após 2s** antes de aceitar o zero.
- Se ainda assim vier zero, comparar com o histórico do banco (`staking_positions.total_deposited_sol`). Se o banco diz que existe posição mas on-chain diz zero, **manter o último valor on-chain conhecido** e logar warning, em vez de zerar a UI.
- Só aceitar zero "definitivo" quando vier de um withdraw explícito daquele tipo.

### 3. Flag de "withdraw em andamento" por tipo
- Adicionar `withdrawingType: 'classic' | 'premium' | null`.
- O efeito de pruning de zero só zera o card cujo tipo bate com `withdrawingType`.
- Outros tipos ficam protegidos durante a operação.

### 4. Merge em vez de replace no `setBalances`
- Trocar `setBalances({...all})` por `setBalances(prev => ({...prev, ...partial}))`, recebendo apenas os campos do tipo recém-lido.
- Garante que refresh do Premium nunca sobrescreve campos do Classic, e vice-versa.

### 5. Em `EarnPositions`, manter card até confirmação
- Em `useEarnPositions.stakingPositions`, considerar a posição ativa se **qualquer** das condições for verdadeira:
  - saldo on-chain > EPS, **ou**
  - `stakingSnapshot.{type}Deposited > 0` **e** o usuário não acabou de resgatar esse tipo específico.
- Isso impede que glitch de RPC remova card de posição cujo banco confirma existência.

### 6. Pós-resgate: refresh diferido + reconciliar
- Após `withdraw`, agendar um segundo `refresh{Type}()` em 4s e outro em 10s para captar a propagação real on-chain do tipo resgatado.
- Se em 10s o saldo daquele tipo for de fato 0, aí sim remover o card.

## Arquivos a alterar

- `src/hooks/useSolanaStaking.ts` — separar refresh por tipo, merge em setBalances, lógica anti zero transitório, refresh diferido pós-withdraw.
- `src/hooks/useEarnPositions.ts` — condição de "posição ativa" combinando on-chain + snapshot + flag de withdraw.
- `src/components/earn/StakingPositionCard.tsx` — opcional: passar e respeitar `isWithdrawingThisType` para esconder só o card resgatado.

## Validação esperada

- Depositar Clássico + Premium → ambos cards aparecem em Posições.
- Resgatar **só** o Premium → card do Premium some, card do Clássico **continua intacto** com mesmo "Total investido" e data.
- Resgatar **só** o Clássico → card do Clássico some, Premium permanece.
- Glitch de RPC retornando zero momentâneo → nenhum card desaparece; segundo refresh confirma e mantém.
- Resgate total real → após até 10s o card correto desaparece.

## Detalhes técnicos

- O bug **não** está no Supabase: `subtractStoredDeposit` é escopado por `type`. Logs vão confirmar que `staking_deposits` do classic continuam intactos após withdraw do premium.
- O ponto fraco é o `Math.max(contextBsolBalance, classicRpc.tokenBalance)` rodando junto com leitura do jito durante a janela imediatamente pós-tx, onde tanto o `getParsedTokenAccountsByOwner` quanto o `UnifiedWalletContext.tokens` podem retornar listas incompletas.
- A correção mantém compatibilidade total com o fluxo já existente: nenhuma mudança no contrato de `useSolanaStaking.withdraw/deposit`.


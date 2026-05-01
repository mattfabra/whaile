Explicar de onde vem o saldo de JitoSOL e tornar o card visível em "Meu Rendimento" mesmo com saldos pequenos

## De onde vem a informação do JitoSOL

O hook `useSolanaStaking.ts` é a única fonte de verdade do saldo Premium (JitoSOL). Ele combina **3 sinais**, nesta ordem:

1. **RPC on-chain (Helius)** — chama `jitoStaking.getBalance()` para ler diretamente o token JitoSOL na sua carteira Solana. Esta é a fonte primária.
2. **Token list do `UnifiedWalletContext**` (`tokens.find(t => t.mint === JITOSOL_MINT)`) — usado como fallback otimista quando o RPC retorna 0 mas a token list já indexou o saldo.
3. `**staking_deposits` no Supabase** — guarda o histórico de depósitos para calcular **rendimento acumulado** (não o saldo em si).

**Não pega do PersonalPortfolio.** O `PersonalPortfolio` lê do `WalletContext` (carteira simulada/legacy). O staking real lê do `UnifiedWalletContext` (carteira Solana real) + RPC direto.

## Por que o card não aparece em "Meu Rendimento (Staking)"

Olhando `EarnStaking.tsx` linha 201-231, o card sempre é **renderizado** (não há condição que esconda). O que pode estar acontecendo com 0.081 JitoSOL:

- O card **está ali**, mas mostrando `0.0000 SOL` porque `premiumSolEquivalent` chega como 0.
- Causa provável: a flag `recentlyWithdrawnRef.premium` ainda está ativa (TTL 60s), forçando `premiumSolEquivalent = 0` na linha 338, **mesmo com saldo real on-chain de 0.081**.
- O override que adicionei em `readType` (linha 134) limpa a flag quando vê saldo > `1e-4` no RPC — mas só roda quando `refreshType` é chamado. Se o RPC inicial retorna 0 (transient) e depois o usuário não dispara refresh, a flag fica.
- Adicionalmente, o card "Resgatar" não aparece porque o botão `Resgatar` em EarnStaking apenas navega para a aba `positions`, e em `Posicoes.tsx` a condição usa `STAKING_DUST = 1e-7` — deveria pegar 0.081, mas se o `premiumSolEquivalent` é 0 por causa da flag, o card lá também some.

## O que corrigir

### 1. `src/hooks/useSolanaStaking.ts`

Tornar a derivação final (linhas 331-346) **respeitar o token balance bruto on-chain** mesmo quando a flag `recentlyWithdrawn` ainda está ativa, desde que o RPC tenha confirmado um saldo real:

```ts
// Se temos balance real do RPC (>= EPS), nunca esconder por causa da flag
const premiumBalance =
  balances.premiumBalance > EPS
    ? balances.premiumBalance                    // RPC viu — sempre mostrar
    : premiumWithdrawn ? 0 : contextJitoBalance; // só zera se RPC viu 0 E withdraw recente
```

A lógica acima já está assim, mas o problema é que `balances.premiumBalance` pode estar 0 porque o `setBalances` otimista do `withdraw` (linha 275-280) zerou o estado e o refresh seguinte ainda não voltou. Adicionar um efeito que, **ao detectar `contextJitoBalance > REAL_BALANCE_THRESHOLD`, força limpeza imediata da flag e refresh**:

```ts
useEffect(() => {
  if (contextJitoBalance > REAL_BALANCE_THRESHOLD && recentlyWithdrawnRef.current.premium) {
    delete recentlyWithdrawnRef.current.premium;
    void refreshType('premium');
  }
  if (contextBsolBalance > REAL_BALANCE_THRESHOLD && recentlyWithdrawnRef.current.classic) {
    delete recentlyWithdrawnRef.current.classic;
    void refreshType('classic');
  }
}, [contextJitoBalance, contextBsolBalance, refreshType]);
```

### 2. `src/components/earn/EarnStaking.tsx`

Hoje o card só mostra "Rendimento acumulado" quando `opt.balance > 0`, mas o **saldo é exibido sempre**. Adicionar um indicador visual claro quando há resíduo (ex: "Saldo residual: 0.081 JitoSOL — Resgate disponível") e um botão direto "Resgatar tudo" no próprio card, em vez de obrigar o usuário a navegar para a aba Posições. Isso evita o problema de "não aparece em lugar nenhum".

### 3. Verificação

Após as mudanças, abrir a aba "Meu Rendimento (Staking)" deve mostrar:

- Card Premium com `0.081 JitoSOL ≈ 0.0834 SOL`
- Botão "Resgatar tudo" funcional ali mesmo, chamando `withdraw('premium', 0, undefined, true)` (forceMax).

## Resposta direta à sua pergunta

**Não, o staking não pega do PersonalPortfolio.** Ele lê:

1. Direto da blockchain Solana via RPC Helius (fonte primária)
2. Da lista de tokens do `UnifiedWalletContext` (fallback)
3. Do Supabase `staking_deposits` (apenas para calcular o rendimento, não o saldo)

O card está sumindo porque uma flag interna de "recém-resgatado" está bloqueando a exibição mesmo com saldo real on-chain. O plano acima corrige isso.
FACA PEGAR  do PERSONAL PORTFOLIO tambem
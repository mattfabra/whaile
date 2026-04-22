

## Bug fix: Alfred não enxerga a wallet Privy

### Causa raiz

Há **dois `UnifiedWalletContext.Provider`** aninhados em `src/components/app/AppProviders.tsx`:

```text
<UnifiedWalletProvider>          ← injeta FALLBACK (address=null, isConnected=false)
  <TransactionProvider>
    <AuthProvider>               ← lê useUnifiedWallet() → recebe FALLBACK ❌
      <WalletProvider>
        <InsuranceProvider>
          <PrivyWrapper>
            <UnifiedWalletProviderInner>   ← injeta valores REAIS do Privy
              {children}                    ← Index, AlfredChat veem valores REAIS ✓
```

Consequências:
1. **`AuthContext` (linha 35) chama `useUnifiedWallet()` mas está acima do provider real** — recebe `address=null, isConnected=false` permanentemente. Resultado: nunca dispara `createUserProfile`, `user.id` permanece `null` no Alfred.
2. No `useAlfredChat`, a regra de status (linha 325-326) é: `if (!address) walletStatus = user?.id ? "loading" : "disconnected"`. Como `user` vem nulo da AuthContext quebrada, qualquer instante em que `address` seja momentaneamente `null` (Privy resolvendo `wallets[]`) cai em **`"disconnected"`** → Alfred responde "você não conectou uma carteira".
3. A resolução de endereço em `UnifiedWalletProviderInner` faz até **5 retries × 2s = 10s**. Se Privy demora mais que isso para popular `wallets[]`, `privyAddress` fica `null` para sempre — sem nenhum mecanismo de re-tentativa quando `wallets` muda depois.
4. `useAlfredChat.sendMessage` nunca loga claramente o estado do Privy/auth no momento do envio — difícil diagnosticar.

### Correção

**1. `src/components/app/AppProviders.tsx` — eliminar o provider duplicado**

Remover o `<UnifiedWalletProvider>` (fallback) externo. Mover `AuthProvider`, `TransactionProvider`, `WalletProvider`, `InsuranceProvider` para **dentro** do `UnifiedWalletProviderInner`, garantindo uma única fonte de verdade:

```text
<NotificationsProvider>
  <PrivyWrapper>
    <UnifiedWalletProviderInner>
      <TransactionProvider>
        <AuthProvider>
          <WalletProvider>
            <InsuranceProvider>
              {children}
```

Renomear `UnifiedWalletProviderInner` para `UnifiedWalletProvider` (e remover o fallback no arquivo do contexto) — ele é o único provider necessário. O `usePrivy()` interno funciona porque está dentro de `PrivyWrapper`. Componentes que precisam ser robustos a "Privy ausente" lidam via `isConnected=false`.

**2. `src/contexts/UnifiedWalletContext.tsx` — resolver wallet de forma reativa, não com retries timeout**

Substituir o `tryResolve()` com `setTimeout` recursivo por um efeito que **reage a mudanças em `wallets`/`user.linkedAccounts`** indefinidamente. Quando Privy popular `wallets[]` (mesmo após 30s), o effect roda de novo e seta `privyAddress`. Sem janela de 10s que falha silenciosamente.

Adicionar log no momento da resolução: `console.log('[UnifiedWallet] State:', { ready, authenticated, walletsCount: wallets.length, linkedCount: user?.linkedAccounts?.length, resolvedPrivy: foundPrivy })`.

**3. `src/hooks/useAlfredChat.ts` — espera robusta + logs claros**

- Antes de enviar, se `authenticated && !address`, esperar até 8s (não só `isLoadingBalance`) por `address` aparecer via ref viva. Já existe `isLoadingBalanceRef`; criar `addressRef` análogo atualizado por effect.
- Logar **antes** da espera e **depois** dela: `console.log('[Alfred] Pre-send wallet state:', { authenticated, hasAddress: !!address, isLoadingBalance, hasUser: !!user?.id })`.
- Recalcular `walletStatus` com a fonte correta de "autenticado": usar `isConnected` do `useUnifiedWallet` (que é `authenticated && !!activeAddress`) E `authenticated` do Privy. Se `authenticated=true` mas `address=null` após 8s, status é `"loading"` (não `"disconnected"`), pois sabemos que há sessão Privy ativa.
- Expor `authenticated` e `isConnected` do `useUnifiedWallet` no escopo do hook para evitar depender de `user?.id` (que pode estar atrasado ou nulo).

**4. `src/services/alfred/alfredService.ts` — log de payload enviado**

Logar no `streamAlfred`: `console.log('[Alfred Service] POST payload:', { hasWalletAddress: !!params.walletAddress, walletStatus: params.userAssets?.walletStatus, hasUserId: !!params.userId })` — confirma que o address chega na requisição.

**5. `supabase/functions/alfred-chat/index.ts` — log do address recebido**

Adicionar no início do handler: `console.log('[alfred-chat] Received:', { hasWallet: !!body.walletAddress, walletStatus: body.userAssets?.walletStatus, hasUserId: !!body.userId })`. Permite confirmar via Supabase logs se o address está chegando ao backend.

### Resultado esperado

| Cenário | Antes | Depois |
|---|---|---|
| Privy autenticado + wallet conectada | "Você não conectou uma carteira" | Alfred lê address e mostra ativos reais |
| Privy ainda inicializando ao abrir o chat | "disconnected" imediato | Espera até 8s; só depois decide; status correto |
| `wallets[]` populado após 10s | Nunca resolve | Effect reativo captura assim que aparece |
| AuthContext consumindo wallet | Sempre `null` (provider duplicado) | Provider único — recebe address real |

### Arquivos alterados

1. `src/components/app/AppProviders.tsx` — colapsar para um único `UnifiedWalletProvider` dentro do `PrivyWrapper`, com Auth/Transaction/Wallet/Insurance dentro dele.
2. `src/contexts/UnifiedWalletContext.tsx` — remover `fallbackValue`/`UnifiedWalletProvider` duplicado; renomear `Inner` para o nome canônico; resolução reativa em vez de retries com timeout; log estruturado.
3. `src/hooks/useAlfredChat.ts` — `addressRef` + espera de 8s baseada em `authenticated`; recalcular `walletStatus` usando `authenticated`/`isConnected`; logs antes/depois.
4. `src/services/alfred/alfredService.ts` — log do payload enviado.
5. `supabase/functions/alfred-chat/index.ts` — log do payload recebido.

Sem alteração em outras telas, banco ou componentes globais. Sem mudança de UX para usuários já conectados — apenas o pipeline de dados é corrigido.


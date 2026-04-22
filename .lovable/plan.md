

## Bug fix: race condition de inicialização do Privy → Alfred

### Causa raiz

O Privy passa por **3 estados** ao iniciar: (1) `ready=false, authenticated=false`, (2) `ready=true, authenticated=true` mas `wallets=[]`, (3) `ready=true, authenticated=true, wallets=[...]`. Hoje o `useAlfredChat` só espera quando `authenticatedRef.current === true`. Na 1ª mensagem da sessão, o usuário frequentemente envia ainda no estado (1) — `authenticated` ainda é `false`. A espera é pulada, snapshot vai com `walletStatus="disconnected"`, Alfred responde "conecte sua carteira". Na 2ª, está no (2) → "carteira sem ativos". Na 3ª, tudo resolveu → resposta correta.

O `UnifiedWalletContext` **já expõe `isLoading: !ready`**, mas ninguém consome isso no caminho do Alfred.

### Correção

**1. `src/hooks/useAlfredChat.ts` — esperar Privy estar `ready` antes de qualquer outra coisa**

- Consumir `isLoading` (que é `!ready`) do `useUnifiedWallet`.
- Criar `privyReadyRef` análogo aos outros refs vivos.
- No início do `sendMessage`, **antes** das esperas de address/balance, adicionar:
  ```ts
  // Wait for Privy to finish initializing (ready === true)
  if (!privyReadyRef.current) {
    const start = Date.now();
    while (!privyReadyRef.current && Date.now() - start < 6000) {
      await new Promise(r => setTimeout(r, 100));
    }
  }
  ```
- Só **depois** que `privyReadyRef.current === true`, recalcular `authenticatedRef.current` e seguir para a espera de address (até 8s) e balance (até 5s).
- Recalcular `walletStatus`:
  - `!privyReadyRef.current` após timeout → `"loading"` (não `"disconnected"`).
  - `privyReady && !authenticated` → `"disconnected"` (verdade absoluta).
  - `authenticated && !address` após 8s → `"loading"`.
  - `address && !isLoadingBalance` → `"connected"`.

**2. `src/components/alfred/AlfredChat.tsx` — UI honesta enquanto Privy carrega**

- Consumir `isLoading` do `useUnifiedWallet` (renomear localmente para `privyLoading` para não conflitar com o `isLoading` do chat).
- Quando `privyLoading === true`:
  - Desabilitar o `<Input>` e o botão `Send`.
  - Trocar o placeholder para `"Carregando sua carteira..."`.
  - Ocultar os chips de sugestão (eles disparam `sendMessage` imediato).
- Não bloquear a expansão do chat — só o envio.

**3. Garantia de coerência: snapshot enviado**

Se após todas as esperas `walletStatus === "loading"`, manter o comportamento atual (omitir balances; backend já lida com `[wallet ainda sincronizando]`). Não há mudança no edge function.

### Resultado esperado

| Momento | Antes | Depois |
|---|---|---|
| 1ª msg, Privy ainda não `ready` | "Conecte sua carteira" | Espera até 6s pelo `ready`; depois espera address; responde correto |
| 1ª msg, Privy `ready` mas `wallets=[]` | "Sem ativos" | Espera até 8s por address; responde correto |
| Input enquanto Privy inicializa | aceita e dispara errado | desabilitado, placeholder "Carregando sua carteira..." |
| Usuário de fato sem login | mesma msg que um logado em loading | "Você ainda não conectou uma carteira" (só após `ready`) |

### Observação fora do escopo

O console mostra `Maximum update depth exceeded` em `AssetDistribution.tsx:46`. É independente deste bug, mas posso corrigir em sequência se quiser — basta pedir.

### Arquivos alterados

1. `src/hooks/useAlfredChat.ts` — `privyReadyRef`, espera de até 6s pelo `ready` antes do resto, lógica de `walletStatus` ancorada em `privyReady`.
2. `src/components/alfred/AlfredChat.tsx` — desabilitar input/chips e mudar placeholder enquanto `privyLoading`.

Sem mudança em backend, banco ou outros componentes.


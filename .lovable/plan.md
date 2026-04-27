## Diagnóstico

A análise confirmou: **não existe segunda validação de `signTransaction` dentro de `meteoraLiquidity.ts`**. O parâmetro `signTransaction` recebido em `removeLiquidityFromPool` (linha 597) é o único usado, e é invocado diretamente em `signedTx = await signTransaction(tx)` (linha 638).

A mensagem `"Função de assinatura indisponível no momento. Tente novamente."` vem de **`src/services/solana/signTransaction.ts:191-194`** (`throwPrivyNotReady`), que é chamado de dentro de `signLegacyTransaction` (a função que `UnifiedWalletContext.signTransactionFn` invoca por baixo dos panos).

### Causa raiz real

Em `signLegacyTransaction`:

1. `resolveWallet(wallets, targetAddress)` filtra `wallets` exigindo que `getWalletAddress(w) === preferredAddress` **(comparação exata de string)**.
2. A wallet embedded da Privy frequentemente expõe o endereço apenas em `wallet.accounts[*].address` e/ou em formatos diferentes (caixa, encoding) do que o `activeAddress` salvo no contexto.
3. Quando nenhuma wallet bate exatamente, `wallet` fica `null`, o fallback `getProvider()` também não acha, e cai em `throwPrivyNotReady()` — mesmo com `signTransactionFn` "existindo" como função no React.

Isso explica perfeitamente os logs:
- ✅ `signTransaction: function` (a função existe — é `signTransactionFn` do contexto)
- ❌ A função é chamada, mas internamente não consegue resolver a wallet Privy → lança o erro genérico.

## Plano de correção

Sem mexer em `meteoraLiquidity.ts` (já está correto). Foco em **`src/services/solana/signTransaction.ts`**:

### 1. Tornar `resolveWallet` mais permissivo para Privy

Quando há `preferredAddress` mas nenhuma wallet bate exatamente:
- Antes de retornar `null`, tentar localizar **qualquer Privy Solana wallet** (`isPrivySolanaWallet`) — a Privy só tem uma embedded por sessão; se ela está conectada e o usuário está autenticado, é a alvo.
- Logar `[Sign] address mismatch — usando única wallet Privy disponível` para diagnóstico.

### 2. Reforçar `getWalletAddress`

- Aceitar também `wallet.address` quando vier de subobjetos (`wallet?.account?.address`, `wallet?.publicKey`).
- Normalizar comparação (trim) em `resolveWallet`.

### 3. Fallback final mais útil em `signLegacyTransaction`

Antes de `throwPrivyNotReady`:
- Se `wallets.length > 0` e existe ao menos uma Privy wallet, chamar `signWithLegacyPrivyWallet` na primeira Privy disponível (mesmo que o address não tenha batido), pois é a única embedded da sessão.
- Só lançar o erro genérico se realmente não há nenhuma wallet utilizável.

### 4. Mensagem de erro mais informativa

Quando `throwPrivyNotReady` for inevitável, incluir no log (não no toast) quantas wallets estavam no array e seus tipos/endereços, para debug futuro.

### 5. Manter logs de debug atuais

Os `[DEBUG hook withdraw]` e `[DEBUG withdraw->service]` ficam por mais um ciclo até confirmarmos a correção; depois removo.

## Arquivos a editar

- `src/services/solana/signTransaction.ts` — único arquivo com mudança funcional.

## Comportamento esperado depois

- Clicar "Resgatar tudo" → `signLegacyTransaction` resolve a Privy wallet mesmo sem match exato de endereço → assina → transação é enviada à Solana → toast de sucesso.
- Erro "Função de assinatura indisponível" só aparece em cenários reais (nenhuma wallet conectada).

---

**Sua avaliação está 100% correta no espírito** (o erro vem de uma resolução interna que não enxerga a wallet correta), só que o ponto exato não é uma "segunda chamada de signTransaction" dentro de `meteoraLiquidity.ts` — é dentro de `signLegacyTransaction` em `signTransaction.ts`, que falha em casar o endereço Privy. A correção é a mesma em espírito: usar o que já está disponível em vez de exigir match estrito.
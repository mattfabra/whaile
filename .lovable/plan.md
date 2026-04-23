

## Diagnóstico atualizado: Liquidez (Meteora DLMM) ainda quebra em 3 pontos

### O que já está em produção (e funciona)
- Validação de saldo SOL (~0.07 SOL de buffer) já existe em `meteoraLiquidity.ts`.
- UI já tem botão "Máx" e exibição de saldo.
- `walletsRef` já está vivo no `UnifiedWalletContext`.

### O que ainda quebra (logs atuais)

**Erro A — `insufficient funds` no `TransferChecked` mesmo com a validação ativa**
A validação atual cobre saldo de SOL e SPL **separadamente**, mas o usuário está depositando num par **SOL/USDT**. O log mostra que o programa Meteora DLMM falhou na hora de **transferir o SECOND token (USDT)**, não SOL. Inspecionando: `getSplTokenBalance` retorna `0` quando o RPC bate em rate-limit ou quando o usuário **não tem ATA do USDT criado ainda** — e o código aceita silenciosamente "0 < amountB" e retorna erro genérico ANTES de chegar na transação. Mas nos logs atuais a transação **chegou a ser montada e enviada**, o que significa que a validação SPL passou (= retornou ≥ amountB), mas a conta on-chain real não tinha o saldo. **Causa mais provável**: o valor que o usuário digitou em USDT é **maior que o saldo real on-chain**, e `getSplTokenBalance` está somando ATAs vazias OU o usuário tem o saldo em **outro programa de token** (Token-2022 não verificado pela função). A função atual só consulta `TOKEN_PROGRAM_ID` padrão via `getParsedTokenAccountsByOwner({ mint })`, que cobre os dois programas — mas **não diferencia ATA com saldo zero de ATA inexistente**.

**Erro B — `403 Forbidden` em `api.mainnet-beta.solana.com` no `getBalance`**
Apesar de `getConnection()` no service estar usando Helius, **o Meteora SDK internamente cria sua própria `Connection`** ao chamar `DLMM.create(connection, address)` — em alguns paths do SDK ele ignora a connection passada e instancia uma nova com o RPC default. O 403 vem de dentro do SDK, não do nosso código. Solução: monkey-patch `Connection.prototype` ou (melhor) **passar `cluster: 'mainnet-beta'` + opções customizadas** e validar com a doc do SDK qual parâmetro força o uso da connection externa.

**Erro C — "Carteira Whaile (Privy) ainda inicializando"**
O loop `for (const tx of transactions)` em `meteoraLiquidity.ts:280` chama `signTransaction(tx)` sequencialmente. **Após a 1ª tx falhar (erro A)**, o `walletsRef` do Privy é reciclado momentaneamente porque o Privy detecta o erro de simulação e re-hidrata. A 2ª chamada cai no novo `throwPrivyNotReady()`. **A espera de 4s no `signTransactionFn` não cobre esse caso** porque `walletsRef.current` chega a `length > 0` mas **com objeto wallet sem `getProvider`** durante a janela de re-hidratação — `resolveWallet` retorna `null` e cai no `throwPrivyNotReady`.

---

### Correções step-by-step

**Passo 1 — Validação de SPL mais robusta** (`src/services/solana/meteoraLiquidity.ts`)
- Em `getSplTokenBalance`, somar saldos de **ambos os programas** (`TOKEN_PROGRAM_ID` + `TOKEN_2022_PROGRAM_ID`) e retornar `null` em vez de `0` quando o RPC falha — para nunca aceitar silenciosamente "saldo zero".
- Se retornar `null`, propagar erro: `"Não foi possível verificar seu saldo de USDT. Tente novamente em alguns segundos."` em vez de prosseguir.
- Adicionar margem de segurança de 0.5% no valor verificado vs solicitado (cobre casos onde o saldo on-chain mudou entre fetch e tx).

**Passo 2 — Forçar Helius dentro do SDK Meteora** (`src/services/solana/meteoraLiquidity.ts`)
- Investigar API de `DLMM.create` (3º argumento aceita `{ cluster, programId }`). Se a SDK não aceitar connection customizada, adicionar **patch global**: substituir o RPC default da SDK via `globalThis.solanaConnection = getConnection()` ou monkey-patch da `Connection` antes do primeiro `DLMM.create`.
- Alternativa robusta: envolver chamadas que usam o RPC interno (`getActiveBin`, `getPositionsByUserAndLbPair`, `simulateTransaction`) em `try/catch` com retry usando nossa connection Helius explicitamente.
- Aumentar timeout de simulação para 60s (já está, manter).

**Passo 3 — Pre-flight de simulação manual** (`src/services/solana/meteoraLiquidity.ts`)
- ANTES de entrar no loop de assinatura, **simular a primeira transação** com nossa connection Helius (`connection.simulateTransaction(tx)`) e se retornar erro `insufficient funds`, abortar com mensagem em PT-BR identificando o token faltante (parser do log de programa).
- Isso captura o erro **antes** do usuário precisar assinar e antes do `walletsRef` ser reciclado.

**Passo 4 — Tornar `signTransactionFn` mais tolerante** (`src/contexts/UnifiedWalletContext.tsx`)
- Aumentar a janela de espera de 4s → **8s** para multi-tx flows.
- Após a espera, se `resolveWallet` ainda retornar `null` mas `walletsRef.current.length > 0`, **forçar uso do primeiro wallet Privy disponível** mesmo sem `provider.signTransaction` (usar `getProvider()` legacy como fallback explícito) em vez de lançar `throwPrivyNotReady`.

**Passo 5 — Mensagem de erro explícita por instrução** (`src/services/solana/meteoraLiquidity.ts`)
- Parser de log: extrair qual instrução do programa falhou (`InitializePosition`, `AddLiquidityByStrategy2`, `TransferChecked`) e mapear para mensagens em PT-BR específicas:
  - `TransferChecked` + `insufficient funds` → "Saldo insuficiente do token X. Você precisa ter pelo menos {amount} {symbol} no momento da transação."
  - `InitializePosition` falha → "Falha ao criar posição na Meteora. Tente reduzir o valor."

**Passo 6 — Limite mínimo de depósito** (`src/components/earn/SolanaLiquidityPools.tsx`)
- Bloquear depósitos muito pequenos que não pagam rent (~$0.50 USD em USDT/USDC, ~0.01 SOL no lado SOL). Mensagem inline: "Valor mínimo: 0.01 SOL + 0.5 USDT (necessário para cobrir taxas da rede)."

---

### Resultado esperado

| Cenário | Antes | Depois |
|---|---|---|
| Depósito SOL/USDT com USDT abaixo do solicitado | Erro `0x1` cripto após assinar | Pre-flight simula → mensagem "Saldo USDT insuficiente" |
| RPC público 403 dentro do SDK | Quebra silenciosa em `getActiveBin` | Helius forçado globalmente; retry com fallback |
| 2ª tx falha por wallets reciclando | "Carteira Whaile inicializando" | Espera 8s + fallback explícito para `getProvider` legacy |
| Erro de programa específico | Hash de instrução cripto | "Falha em InitializePosition. Tente reduzir o valor." |
| Depósito ínfimo (rent-poor) | Trava sem erro claro | Bloqueio com valor mínimo sugerido |

### Arquivos alterados

1. `src/services/solana/meteoraLiquidity.ts` — `getSplTokenBalance` cobrindo ambos os programas + retorno `null` em falha; pre-flight `simulateTransaction`; parser de log de erro; força Helius via patch.
2. `src/contexts/UnifiedWalletContext.tsx` — espera ampliada para 8s + fallback explícito `getProvider` quando `resolveWallet` retorna `null`.
3. `src/components/earn/SolanaLiquidityPools.tsx` — validação de valor mínimo no diálogo.

Sem mudança em backend, banco, outras telas (Staking, Farming, Lending, RWA), Alfred ou onboarding.


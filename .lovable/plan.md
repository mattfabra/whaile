

## Plano: Corrigir integração Kamino Finance (Lending & Borrow)

### Problema identificado

O serviço `kaminoLendingService.ts` usa endpoints REST inexistentes (`/v2/lending/deposit`, `/v2/lending/withdraw`, etc.). A API real do Kamino usa endpoints no path `/ktx/klend/...` com parâmetros diferentes. Além disso, o fluxo de borrow não deposita o colateral on-chain antes de pegar emprestado.

### O que será corrigido

**1. Corrigir endpoints da API Kamino** (`src/services/solana/kaminoLendingService.ts`)

Substituir TODOS os endpoints falsos pelos endpoints reais da API KTX do Kamino:

| Operação | Endpoint atual (errado) | Endpoint correto |
|----------|------------------------|-------------------|
| Depósito | `POST /v2/lending/deposit` | `POST /ktx/klend/deposit` |
| Resgate | `POST /v2/lending/withdraw` | `POST /ktx/klend/withdraw` |
| Empréstimo | `POST /v2/lending/borrow` | `POST /ktx/klend/borrow` |
| Pagamento | `POST /v2/lending/repay` | `POST /ktx/klend/repay` |
| APY/Métricas | `GET /v2/lending/markets/.../reserves` | `GET /kamino-market/{pubkey}/reserves/metrics` |

**2. Corrigir parâmetros das chamadas**

Os parâmetros atuais estão errados. Correções necessárias:
- `owner` → `wallet` (nome do campo)
- `reserve`: enviar o **endereço da reserva** (não o mint do token). Buscar dinamicamente do endpoint de métricas
- `amount`: enviar como **string decimal** (ex: `"1.5"`) em vez de lamports inteiros
- Remover campo `market` do body (já está no path para métricas, e no body para KTX usa `market` corretamente)

**3. Buscar endereços das reservas dinamicamente**

Adicionar mapeamento de reserve addresses por token. Buscar do endpoint `GET /kamino-market/{market}/reserves/metrics` que retorna:
- `reserve`: endereço da reserva (base58)
- `liquidityToken`: símbolo (SOL, USDC, etc.)
- `liquidityTokenMint`: mint address
- `supplyApy`, `borrowApy`: taxas reais

Cachear esses dados para uso nas transações.

**4. Corrigir fluxo de borrow (colateral)**

O fluxo atual pula o depósito de colateral. Corrigir para:
1. Primeiro: depositar o token de colateral via `/ktx/klend/deposit`
2. Depois: executar o borrow via `/ktx/klend/borrow`
3. São **duas transações separadas** que o usuário precisa assinar

**5. Corrigir endpoint de métricas/APY**

Substituir `fetchKaminoReserves()` para usar o endpoint correto:
```
GET https://api.kamino.finance/kamino-market/7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF/reserves/metrics
```

A resposta retorna array com objetos contendo `reserve`, `liquidityToken`, `supplyApy`, `borrowApy`, etc.

### Arquivos modificados

1. **`src/services/solana/kaminoLendingService.ts`** — Reescrever: corrigir todos os endpoints, parâmetros, e adicionar cache de reserve addresses
2. **`src/components/lending/KaminoBorrowTab.tsx`** — Atualizar fluxo de borrow para executar 2 transações (depósito de colateral + borrow)
3. **`src/services/solana/kaminoLending.ts`** — Corrigir endpoints (mesmo problema do outro arquivo de serviço)

### Detalhes técnicos

**Formato correto das chamadas KTX:**
```
POST https://api.kamino.finance/ktx/klend/deposit
Body: {
  "wallet": "UserWalletBase58",
  "market": "7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF",
  "reserve": "ReserveAddressBase58",  // NOT mint address
  "amount": "1.5"                     // decimal string, NOT lamports
}
Response: base64-encoded VersionedTransaction
```

**Fluxo de borrow corrigido:**
1. Usuário seleciona colateral (ex: 1 SOL) e valor a pegar (ex: 50 USDC)
2. Sistema busca reserve address do SOL
3. Transação 1: `POST /ktx/klend/deposit` com SOL como colateral → assinar → enviar
4. Transação 2: `POST /ktx/klend/borrow` com USDC como token a receber → assinar → enviar
5. Se qualquer transação falhar, informar o usuário com mensagem clara


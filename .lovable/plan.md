## Problema

Ao investir ou resgatar em **Renda Real**, os cards que mostram a posição (grid "Minha Renda Real" em Posições, "Posições Ativas" na Home e o bloco "Renda Real" na Home) só atualizam depois de segundos — às vezes é preciso recarregar ou trocar de página.

## Causa raiz

Cada hook de RWA (`useOndoUsdyDR`, `useMapleSyrup`, `useKaminoUsdc`, `useProtectedRwa`) é instanciado **independentemente** em 4 lugares (RwaSection, Posicoes, usePositionsSnapshot e RealYieldBlock). Cada instância tem seu próprio `useState('balance')`.

Quando a instância do `RwaSection` finaliza a operação:
- Atualiza otimisticamente **apenas o próprio state**.
- Dispara `portfolio-updated`, que os outros consumidores escutam via `subscribeToPortfolioUpdate` — com **coalesce de 2500 ms** — e só então chamam `refresh()`.
- O `refresh()` depende de RPC/DB que podem levar mais alguns segundos para refletir a mudança (finalização Solana + invalidação de cache).

Resultado: as outras instâncias ficam com valor antigo até o refresh eventualmente propagar.

## Solução

Criar um canal **cross-instance imediato** de mudança de saldo de RWA, sem depender do coalesce nem de round-trip RPC.

### 1. Novo utilitário `src/hooks/rwa/rwaBalanceCache.ts`

Adicionar helpers de pub/sub em cima do cache já existente:
- `emitRwaBalanceChanged(wallet, asset, balance)` — dispara um `CustomEvent('rwa-balance-changed')` com `{ wallet, asset, balance }` e atualiza o cache (usando `confirmedZero: true` quando `balance === 0`).
- `subscribeRwaBalanceChanged(handler)` — helper para hooks se inscreverem, filtrando por `asset` interno.

### 2. Cada hook RWA (`useOndoUsdyDR`, `useMapleSyrup`, `useKaminoUsdc`, `useProtectedRwa`)

- No **deposit success**: além de `setBalance(prev + amountUsdc)`, chamar `emitRwaBalanceChanged(address, ASSET, novoSaldo)` **imediatamente** após o swap confirmar (antes do `void refresh()`).
- No **withdraw success**: além de `setBalance(0)`, chamar `emitRwaBalanceChanged(address, ASSET, 0)` imediatamente.
- Adicionar `useEffect` que escuta `rwa-balance-changed` filtrando pelo próprio `ASSET` e `wallet`, e faz `setBalance(payload.balance)` sem esperar refresh nem RPC.

Isso garante que TODAS as instâncias do mesmo hook (em qualquer parte da árvore) reflitam a mudança em <16 ms.

### 3. Preservar o refresh de reconciliação

O `void refresh()` existente continua rodando em background para reconciliar com estado on-chain (por exemplo, valor final exato após rebase do USDY). Se o refresh retornar um valor diferente do otimista, ele sobrescreve normalmente.

### 4. Validação manual

- **Investir** em Dólar Rendendo com carteira conectada:
  - Card em Renda Real deve mostrar o novo saldo assim que o swap confirmar.
  - Grid "Minha Renda Real" em Posições deve aparecer imediatamente ao trocar de aba.
  - "Posições Ativas" e bloco "Renda Real" na Home devem refletir o novo saldo sem reload.
- **Resgatar** a mesma posição:
  - Card deve sumir do grid de Posições e do bloco Home sem reload.
- Repetir com Maple (Renda Fixa) e Investimento Protegido.

## Detalhes técnicos

**Arquivos alterados:**
- `src/hooks/rwa/rwaBalanceCache.ts` — adicionar `emitRwaBalanceChanged` / `subscribeRwaBalanceChanged`.
- `src/hooks/rwa/useOndoUsdyDR.ts` — emitir evento + subscrever.
- `src/hooks/rwa/useMapleSyrup.ts` — idem.
- `src/hooks/rwa/useKaminoUsdc.ts` — idem.
- `src/hooks/rwa/useProtectedRwa.ts` — idem (emitir por sub-produto conforme suas regras internas de composição).

**O que NÃO muda:**
- `usePositionsSnapshot` continua agregando via hooks — a atualização acontece porque os hooks agora sincronizam entre si.
- `subscribeToPortfolioUpdate` (coalesce 2500 ms) permanece para reconciliação assíncrona.
- Nenhuma mudança em modais, componentes de UI ou lógica de swap/DB.

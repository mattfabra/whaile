## Plano

### Objetivo
Eliminar de vez as chamadas diretas do browser para `dlmm-api.meteora.ag`, buscar posições DLMM prioritariamente via SDK on-chain da Meteora, manter fallback sem CORS, e garantir que a posição USDT/USDC apareça em:
- Earn → Posições
- Earn → Liquidez (botão Resgatar no card)
- Personal Portfolio
- Portfolio Value

### Implementação

1. **Remover a rota REST sem CORS do fluxo principal**
   - Parar de usar `fetchDlmmPositionsViaApi()` como fonte primária em `useMeteoraLiquidity`.
   - Garantir que nenhuma chamada client-side a `https://dlmm-api.meteora.ag/...` permaneça ativa.
   - Manter a descoberta principal exclusivamente via SDK usando o RPC central (`getSolanaConnection`), sem fallback para `api.mainnet-beta.solana.com`.

2. **Fortalecer a descoberta on-chain via SDK da Meteora**
   - Fazer `getAllUserLiquidityPositionsOnchain(wallet)` ser a fonte principal.
   - Normalizar corretamente o retorno de `DLMM.getAllLbPairPositionsByUser(...)` para os 7 pares suportados.
   - Somar, por par:
     - `positionXAmount` / `positionYAmount` para saldo atual
     - `feeX` / `feeY` para fees acumuladas
   - Filtrar posições vazias/dust sem esconder posições reais.
   - Preservar o fallback por pool (`getUserLiquidityPosition`) caso a busca bulk do SDK falhe.

3. **Adicionar fallback sem CORS de forma segura**
   - Implementar um fallback secundário que não dependa de CORS do browser.
   - Prioridade de fallback:
     1. SDK bulk on-chain
     2. SDK por pool
     3. proxy server-side/edge function para consultar fonte externa quando necessário
   - Se a alternativa pública sugerida estiver indisponível, encapsular a consulta em Edge Function para o frontend nunca chamar origem bloqueada por CORS.
   - Resultado: o frontend falará apenas com RPC/SDK ou com um endpoint próprio com CORS controlado.

4. **Enriquecer o modelo de posição de liquidez**
   - Expandir `LiquidityPositionValue` / `OnchainLiquidityDiscovery` para incluir fees acumuladas por token.
   - Ajustar `useMeteoraLiquidity` para hidratar `onChainPositions` com:
     - saldo atual
     - fees
     - endereço do par, se útil para debug/mapeamento
   - Continuar reconciliando com `farming_deposits` (`liq-*`) para custo histórico e data de entrada.

5. **Corrigir a lógica de UI em Earn → Liquidez**
   - Em `SolanaLiquidityPools.tsx`, exibir o bloco de posição e o botão **Resgatar** quando houver:
     - depósito histórico local, ou
     - posição on-chain descoberta via SDK
   - Hoje o card depende demais de `userDeposit`; o ajuste deve usar também a posição on-chain como critério de visibilidade.
   - Mostrar:
     - par
     - saldo atual
     - valor em USD/BRL
     - fees acumuladas
     - botão Resgatar

6. **Corrigir a montagem de posições em Earn → Posições**
   - Em `useEarnPositions`, montar `liquidityPositions` a partir da união entre:
     - depósitos do Supabase
     - posições on-chain descobertas
   - Para posições existentes só on-chain, criar item mesmo sem registro anterior no banco.
   - Exibir fees acumuladas separadamente do principal, em vez de estimar tudo apenas como `current - deposited`.

7. **Garantir exibição em Personal Portfolio e soma no Portfolio Value**
   - Manter liquidez como valor adicional positivo no `PortfolioSummary`.
   - Validar o bloco `LiquidityPositionsBlock` para renderizar também posições descobertas on-chain reconciliadas.
   - Não subtrair liquidez do total em nenhum cálculo.

8. **Robustez do resgate e estados de erro**
   - Manter o fluxo de `removeLiquidityFromPool` com timeout de confirmação e garantir liberação de loading em todos os erros.
   - Se a posição existir on-chain mas o resgate falhar, mostrar toast claro e nunca deixar modal preso em “Processando”.
   - Após resgate bem-sucedido, limpar cache local e recarregar posições.

9. **Verificação final**
   - Confirmar que não há mais chamadas client-side para `dlmm-api.meteora.ag`.
   - Confirmar zero erro de CORS no console.
   - Confirmar que a posição USDT/USDC aparece em:
     - Earn → Posições
     - Earn → Liquidez
     - Personal Portfolio
   - Confirmar que o Portfolio Value inclui a liquidez.

### Arquivos principais envolvidos
- `src/services/solana/meteoraLiquidity.ts`
- `src/hooks/useMeteoraLiquidity.ts`
- `src/hooks/useEarnPositions.ts`
- `src/components/earn/SolanaLiquidityPools.tsx`
- `src/components/earn/EarnPositions.tsx`
- `src/components/portfolio/LiquidityPositionsBlock.tsx`
- `src/components/portfolio/PortfolioSummary.tsx`
- possivelmente `supabase/functions/...` se o fallback precisar de proxy server-side

### Detalhes técnicos
- O SDK da Meteora já está instalado e já existe uso de `DLMM.getAllLbPairPositionsByUser(...)`; o principal ajuste é torná-lo a fonte oficial e completa.
- O projeto já possui RPC centralizado em `src/services/solana/rpc.ts`; a implementação deve reutilizar esse connection provider.
- O código atual ainda contém `fetch('https://dlmm-api.meteora.ag/position/owner/...')` em `src/services/solana/meteoraLiquidity.ts`; esse trecho deve sair do caminho do browser.
- Para fees acumuladas, há referência funcional em `meteoraFarming.ts` usando `position.positionData.feeX` e `feeY`; o mesmo padrão pode ser reaproveitado para liquidez.
- Se o fallback externo for necessário, ele deve ser acessado pelo frontend via endpoint próprio com CORS correto, nunca direto do browser para a origem bloqueada.

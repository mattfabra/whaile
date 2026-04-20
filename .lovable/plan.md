
Objetivo: garantir que os cards de Staking em “Posições” nunca sumam enquanto o usuário ainda tiver saldo on-chain positivo de bSOL ou jitoSOL.

### Diagnóstico
O problema não está no saldo on-chain do staking em si. Pelos logs, `classicStaking.getBalance()` e `jitoStaking.getBalance()` continuam encontrando saldo positivo após a inatividade.

O sumiço acontece na camada de agregação em `useEarnPositions` por dois pontos frágeis:

1. `useEarnPositions` zera `stakingSnapshot` imediatamente quando `walletAddress` fica falsy, mesmo que isso aconteça só por uma oscilação temporária do Privy/UnifiedWallet.
2. O carregamento histórico usa `withTimeoutFallback(...)` com fallback vazio. Se Supabase atrasar, o hook aceita snapshot vazio e sobrescreve o estado anterior com zero.
3. Quando esses dois eventos coincidem com remount/reconciliação após inatividade, a UI entra em estado “sem posições” mesmo com saldo on-chain real ainda existente.

### Solução
Trocar a lógica de “estado atual” por uma lógica de “último estado válido confirmado”, onde zeros só podem substituir dados anteriores quando houver confirmação suficiente.

### Implementação

#### 1. Não zerar snapshot por perda transitória de `walletAddress`
Em `src/hooks/useEarnPositions.ts`:
- Remover o reset imediato de `stakingSnapshot` e `rwaHistory` no bloco:
  - `if (!walletAddress) { setStakingSnapshot(...zero...); setRwaHistory([]); return; }`
- Substituir por uma limpeza apenas quando houver logout/desconexão real confirmada, não por oscilação temporária de endereço.
- Manter o último snapshot válido enquanto o endereço estiver em reconciliação.

#### 2. Tornar o histórico “non-destructive”
No `loadHistory()`:
- Se `staking_positions` ou `staking_deposits` vierem vazios por timeout/fallback, não sobrescrever `stakingSnapshot` atual com zero.
- Só atualizar `stakingSnapshot` quando houver:
  - resposta real do banco, ou
  - uma leitura consistente que prove saldo zerado.
- Se o resultado for timeout-fallback, preservar o último snapshot válido.

#### 3. Introduzir “last known valid staking state”
Ainda em `useEarnPositions.ts`:
- Criar um cache em memória para último estado válido, por exemplo:
  - último `stakingSnapshot` válido
  - último conjunto de `stakingPositions` válidos
- Atualizar esse cache apenas quando houver:
  - saldo on-chain > EPS, ou
  - snapshot histórico > EPS
- Se ocorrer refresh ruim, timeout, remount ou wallet flicker, usar esse último estado válido para manter os cards visíveis.

#### 4. Reforçar a regra de posição ativa
Na montagem de `stakingPositions`:
- Considerar ativo se qualquer uma destas condições for verdadeira:
  - `classicBalance > EPS` ou `classicSolEquivalent > EPS`
  - `premiumBalance > EPS` ou `premiumSolEquivalent > EPS`
  - snapshot histórico > EPS
  - último estado válido conhecido > EPS
- Isso torna o on-chain a fonte principal de verdade, com histórico como suporte de persistência.

#### 5. Blindar contra oscillation do `UnifiedWalletContext`
Em `src/contexts/UnifiedWalletContext.tsx`:
- Evitar limpar endereço/saldos instantaneamente durante reconciliação do Privy quando `authenticated` continua verdadeiro.
- Separar:
  - estado “desconectado de fato”
  - estado “re-resolvendo endereço”
- Durante re-resolução, preservar `activeAddress`, `tokens` e `solBalance` anteriores até que o novo fetch confirme o contrário.

#### 6. Guardar empty state atrás de confirmação forte
Em `EarnPositions.tsx` / `useEarnPositions.ts`:
- “Você ainda não tem posições ativas” só deve aparecer quando:
  - leitura on-chain foi concluída,
  - histórico foi carregado com sucesso,
  - não existe saldo atual,
  - não existe snapshot válido,
  - não existe último estado válido cacheado.
- Se ainda houver reconciliação em andamento, mostrar loading leve ou manter os cards antigos, nunca o empty state definitivo.

#### 7. Refresh automático sem destruir UI
Manter o refresh periódico, mas com comportamento seguro:
- `refreshAll()` continua atualizando normalmente.
- Se um refresh vier incompleto, preservar o render anterior.
- Só remover um card quando houver evidência consistente de que aquele tipo específico foi realmente zerado.

### Arquivos a alterar
- `src/hooks/useEarnPositions.ts`
  - remover reset destrutivo
  - adicionar last-known-valid cache
  - tornar loadHistory non-destructive
  - endurecer regra de posição ativa
  - endurecer critério do empty state
- `src/contexts/UnifiedWalletContext.tsx`
  - evitar limpeza prematura durante reconciliação de carteira
  - preservar endereço/tokens enquanto Privy re-resolve
- `src/components/earn/EarnPositions.tsx`
  - opcionalmente ajustar exibição de loading vs empty state para refletir reconciliação

### Validação esperada
- Usuário deposita Clássico + Premium → ambos cards aparecem.
- Após minutos de inatividade → ambos cards continuam aparecendo.
- Se houver timeout no Supabase → cards permanecem.
- Se `walletAddress` oscilar temporariamente → cards permanecem.
- Empty state só aparece quando o usuário realmente não tiver saldo on-chain nem posição histórica.
- Se o usuário resgatar de fato um tipo → apenas aquele card sai após confirmação consistente.

### Detalhes técnicos
- Hoje o hook aceita fallback vazio do banco como se fosse verdade final. Esse é o principal erro.
- O saldo on-chain já está sendo encontrado corretamente em `classicStaking` e `jitoStaking`; o problema é a camada de composição da UI.
- A correção deve priorizar “preservar último estado válido” em vez de “zerar agressivamente”.
- Isso resolve tanto o sumiço após inatividade quanto glitches de reconexão do Privy no mobile.

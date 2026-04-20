
Objetivo: garantir que a Whaile mostre exatamente os ativos SPL da wallet ativa on-chain, inclusive jitoSOL, e eliminar qualquer caminho em que um token existente no Solscan deixe de aparecer na UI.

O que a Whaile usa hoje como fonte on-chain:
- A fonte principal é `UnifiedWalletContext.fetchBalances`.
- Ele resolve a wallet ativa em `UnifiedWalletContext`:
  - Privy/Whaile Wallet tem prioridade;
  - externa só entra se não houver Privy ativa.
- Depois consulta Solana RPC com:
  - `getBalance` para SOL;
  - `getParsedTokenAccountsByOwner` para SPL;
  - tanto `TOKEN_PROGRAM_ID` quanto `TOKEN_2022_PROGRAM_ID`;
  - em mais de um RPC, mesclando os resultados.
- `useOnchainAssets`, `My Wallet`, `Personal Portfolio` e parte do Earn consomem essa lista.

Diagnóstico provável do problema restante:
1. O token pode estar sendo lido, mas some em filtros visuais de “dust”:
- `useOnchainAssets` só empurra SPL se `token.amount > 0.00001`
- `PersonalPortfolio` filtra por `asset.amount > 0.00001`
- `usePortfolioCalculations` também ignora abaixo desse threshold
- `MyWalletPanel` hoje mostra acima de `1e-6`

2. Pode haver divergência de endereço:
- se o Solscan aberto for de uma wallet e a Whaile estiver usando outra wallet ativa, o jitoSOL nunca vai aparecer.
- hoje isso é silencioso; a UI não deixa claro qual endereço foi usado para o fetch.

3. O Earn ainda usa leitura paralela própria em alguns pontos (`useSolanaStaking`, `jitoStaking.getBalance`), então mesmo corrigindo wallet/portfolio, o resgate pode continuar inconsistente se não houver alinhamento total com a mesma fonte.

Plano de correção:

1. Consolidar a regra de descoberta de ativos on-chain
- Manter `UnifiedWalletContext.fetchBalances` como única fonte de verdade.
- Preservar leitura robusta com:
  - `uiAmountString`
  - fallback `amount / 10^decimals`
  - soma por mint entre múltiplas token accounts
  - leitura de `TOKEN_PROGRAM_ID` e `TOKEN_2022_PROGRAM_ID`
- Criar uma regra explícita: qualquer SPL com saldo calculado `> 0` entra no estado `tokens`.
- Não esconder token por threshold no nível de descoberta.

2. Remover filtros que escondem ativos válidos
- Em `useOnchainAssets`, trocar o corte `> 0.00001` por `> 0`.
- Em `PersonalPortfolio`, parar de filtrar ativos on-chain por `DUST_THRESHOLD`; usar apenas `> 0`.
- Em `usePortfolioCalculations`, usar `> 0` para ativos on-chain, evitando zerar valor/omitir token pequeno.
- Em `MyWalletPanel`, manter ocultação apenas para saldo exatamente zero, não para saldo pequeno.
- Resultado: todo token SPL real aparece em My Wallet e Personal Portfolio.

3. Tornar o endereço consultado totalmente visível
- Exibir/usar claramente o `activeAddress` da `UnifiedWalletContext` como “endereço sendo consultado”.
- Adicionar logs claros quando houver:
  - Privy ativa e externa conectada
  - mudança de wallet ativa
  - fetch concluído com lista de mints encontrados
- Isso evita o cenário “o Solscan mostra em um endereço e a Whaile consulta outro”.

4. Alinhar Earn com a mesma fonte de verdade
- Ajustar `useSolanaStaking` para priorizar integralmente os saldos vindos de `UnifiedWalletContext.tokens`.
- Manter RPC direto apenas como fallback técnico, nunca como fonte divergente de UI.
- Garantir que jitoSOL encontrado em `tokens` apareça como posição resgatável no Earn mesmo sem snapshot perfeito no banco.
- Assim, se o token está na wallet, ele aparece e pode ser resgatado.

5. Garantir nome/símbolo/preço corretos para jitoSOL
- Confirmar resolução por `SOLANA_KNOWN_TOKENS` e `jupiterTokenCache` para:
  - mint `J1toso...`
  - símbolo `jitoSOL`
  - nome `Jito Staked SOL`
- Manter cotação em USD via `useCryptoPrices` com fallback já existente.

6. Adicionar proteção contra regressão
- Centralizar um helper para “ativo visível” com duas políticas separadas:
  - descoberta on-chain: `amount > 0`
  - limpeza visual de saldo realmente zerado: `amount <= 0`
- Evitar thresholds diferentes espalhados em wallet, portfolio e cálculos.
- Adicionar testes para garantir:
  - jitoSOL `0.081` aparece;
  - token desconhecido com saldo pequeno também aparece;
  - token com saldo `0` não aparece;
  - `TOKEN_2022` também entra quando existir.

Arquivos a ajustar:
- `src/contexts/UnifiedWalletContext.tsx`
- `src/hooks/useOnchainAssets.ts`
- `src/components/wallet/MyWalletPanel.tsx`
- `src/components/portfolio/PersonalPortfolio.tsx`
- `src/components/portfolio/hooks/usePortfolioCalculations.ts`
- `src/hooks/useSolanaStaking.ts`
- opcionalmente `src/services/solana/jitoStaking.ts` e `src/services/solana/classicStaking.ts` para manter a mesma lógica de leitura

Validação esperada:
- o endereço usado pela Whaile fica claro e bate com o endereço conferido no Solscan;
- jitoSOL com saldo `0.081` aparece em My Wallet;
- o mesmo jitoSOL aparece em Personal Portfolio;
- o token entra no Earn/Posições para permitir resgate;
- qualquer outro SPL com saldo real on-chain também passa a aparecer;
- apenas tokens com saldo zero deixam de ser exibidos.

Detalhes técnicos:
- Hoje o fetch on-chain já usa o RPC da Solana via `getParsedTokenAccountsByOwner`, não Solscan.
- Solscan é a referência visual do usuário, mas a Whaile depende do RPC configurado + wallet ativa resolvida no app.
- O maior risco atual não parece ser a leitura bruta do mint em si, mas sim:
  1) filtros de exibição por threshold;
  2) possível consulta do endereço ativo errado;
  3) divergência entre Wallet/Portfolio e Earn.

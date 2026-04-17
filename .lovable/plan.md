
Objetivo: reescrever a aba "Posições" do Earn para que ela funcione como fonte de verdade dos investimentos do usuário, priorizando on-chain quando existir saldo real e usando Supabase apenas para histórico, datas e cálculo de rendimento.

1. Diagnóstico e causa raiz
- A implementação atual já mistura RPC + Supabase, mas está fragmentada em vários hooks e regras diferentes.
- O card de Staking depende de `solEquivalent` e histórico parcial, então posições antigas podem continuar invisíveis.
- A aba não centraliza todos os tipos de posição: hoje Staking/Farming/RWA aparecem de formas diferentes e Liquidez nem entra no fluxo principal.
- A sincronização retroativa de staking está frágil e o `upsert` desejado pelo usuário não é seguro hoje porque `staking_deposits` não tem unicidade por `wallet_address,type`.

2. Reescrita da aba Posições
Vou substituir a lógica atual por um agregador único, isolado dentro do módulo Earn:
- Criar um hook central `useEarnPositions` para montar uma lista única de posições.
- Cada posição terá um formato padronizado: `id`, `category`, `title`, `subtitle`, `invested`, `currentValue`, `yield`, `depositDate`, `canWithdraw`, `withdrawAction`.
- A UI da aba passará a renderizar essa lista agrupada em:
  - Meu Rendimento
  - Minha Liquidez
  - Meus Grupos de Investimento
  - Minha Renda Real

3. Fonte de verdade por categoria
- Staking:
  - Buscar jitoSOL e bSOL diretamente on-chain via Helius/RPC.
  - Calcular equivalente em SOL via `jupiter-proxy` com fallback 1.03/1.02.
  - Se houver saldo on-chain sem histórico, criar/sincronizar registro retroativo no Supabase.
  - Resgatar usando o fluxo atual de swap LST → SOL com assinatura Privy.
- Liquidez:
  - Ler depósitos do usuário em `farming_deposits` com prefixo `liq-`.
  - Buscar posição atual on-chain via hook de liquidez.
  - Exibir e resgatar direto da aba Posições.
- Farming:
  - Ler depósitos do Supabase.
  - Buscar posição/rendimento atual via hook existente.
  - Exibir controle e resgate na própria aba.
- Renda Real:
  - Ler histórico do Supabase.
  - Usar hooks existentes para saldo atual.
  - Exibir rendimento acumulado e ação de resgate/navegação.

4. Ajustes de dados necessários
- Criar uma migration para adicionar uma restrição única compatível com sincronização retroativa de staking:
  - `unique (wallet_address, type)` em uma tabela-resumo nova ou em uma nova tabela de snapshot
  - manter `staking_deposits` como histórico de eventos
- Melhor abordagem:
  - manter `staking_deposits` como ledger
  - criar `staking_positions` como estado resumido por `wallet_address + type`
  - a aba Posições lê `staking_positions` para histórico resumido e o on-chain para saldo atual
- Isso evita duplicidade, permite `upsert` seguro e não quebra o histórico existente.

5. UI/UX da nova aba
- Mostrar cards sempre que existir posição real, mesmo sem histórico completo.
- Exibir:
  - saldo atual
  - valor investido
  - rendimento acumulado
  - data do primeiro aporte
  - ação de resgate
- Atualização automática a cada 60s.
- Empty state apenas quando nenhuma categoria tiver posição.
- Manter a política existente: botão "Resgatar" da aba Staking continua levando para "Posições".

6. Escopo exato de arquivos
- Reescrever:
  - `src/components/earn/EarnPositions.tsx`
- Criar/organizar lógica:
  - `src/hooks/useEarnPositions.ts` ou `src/hooks/useEarnPositions/*`
  - possivelmente um pequeno util para normalizar cards de posição
- Ajustar integração:
  - `src/hooks/useSolanaStaking.ts`
  - `src/components/earn/StakingPositionCard.tsx`
  - possivelmente cards de Farming/Liquidez/RWA para padronizar ações e métricas
- Banco:
  - migration para estrutura de sincronização estável do staking

7. Resultado esperado
- Qualquer staking antigo com jitoSOL/bSOL real na wallet aparece em Posições.
- O usuário consegue acompanhar e resgatar os investimentos pela aba Posições.
- A aba passa a refletir a realidade do usuário: blockchain para saldo atual, Supabase para histórico e rendimento.
- Nenhuma outra tela fora do Earn será alterada.

Detalhes técnicos
- Prioridade de leitura:
  - saldo atual: RPC/on-chain
  - custo base, data e histórico: Supabase
- Estratégia de rendimento:
  - staking: `saldo atual em SOL - capital registrado`
  - farming/liquidez: saldo/posição atual vs somatório depositado
  - RWA: saldo atual vs total investido
- Segurança e consistência:
  - assinatura continua via `useSolanaSign`
  - chamadas externas continuam via `jupiter-proxy`
  - sem alterar Quick Trade, Alfred, Lending ou outras áreas

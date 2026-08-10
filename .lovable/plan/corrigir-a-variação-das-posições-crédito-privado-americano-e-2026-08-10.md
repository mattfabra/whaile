# Corrigir a variação das posições (Crédito Privado Americano e demais investimentos)

## O que eu verifiquei

Consultei o banco: a tabela `rwa_investments` está **totalmente vazia** (nenhuma linha, para nenhuma carteira), enquanto `staking_deposits` tem 23 linhas. Ou seja, o aporte de 8 de agosto no Crédito Privado Americano não tem registro no banco.

Isso explica exatamente os três sintomas do card:

- **"+R$ 0,00 · +0,00%"** — os hooks de Renda Real (`useMapleSyrup`, `useOndoUsdyDR`, `usePaxgGold`, `useKaminoUsdc`) só calculam variação quando existe linha no banco com o valor investido (`amount_usdc`) e a quantidade comprada (`amount_usdy`). Sem linha, o código força `variationUsd = 0` e `currentValueUsd = balance`.
- **Data errada (29/07)** — sem `created_at` no banco, o card cai no fallback local `positionFirstSeen`, que grava a data em que a posição foi *vista pela primeira vez no navegador*, não a data do aporte.
- **"Inclui o custo de entrada (~1%)"** — essa nota aparece sempre que a variação é ≤ 0, ou seja, sempre que o cálculo falha.

Ainda **não está confirmado** por que a linha não foi gravada (falha de RLS/sessão no momento do insert, exceção antes do insert, ou remoção posterior). Investigar isso é o primeiro passo do plano.

## Objetivo

A variação (valorização/desvalorização) deve aparecer **imediatamente e sempre**, em qualquer investimento (Renda Real, Ouro, Staking, Liquidez), mesmo que o banco falhe.

## Plano

### 1. Descobrir por que o registro do aporte não é gravado
- Instrumentar o insert dos hooks de Renda Real e do executor do Alfred: logar o erro completo do Supabase e a sessão (autenticado ou não) no momento do aporte.
- Validar a política RLS `wallet_is_registered` com a sessão real do app (o perfil existe, então a suspeita principal é sessão ausente/expirada na hora do insert).
- Corrigir a causa encontrada e garantir retry: se o insert falhar, gravar o registro numa fila local e reenviar no próximo carregamento com sessão válida.

### 2. Deixar a variação independente do banco (correção estrutural)
Nova fonte de custo em camadas, aplicada a todos os produtos:

1. Linha em `rwa_investments` (fonte preferida).
2. **Registro local de aporte** (novo): no momento do depósito, gravar em `localStorage` carteira, produto, data, valor em USD, valor em BRL e quantidade de token recebida — antes mesmo do insert no banco. É gravado sempre, o banco passa a ser apenas a cópia durável.
3. **Preço de entrada observado**: se não houver nenhum dos dois (posição anterior a esta correção), gravar na primeira leitura a cotação atual do token como preço de referência e mostrar a variação a partir dali, com a data marcada como aproximada.

O valor de mercado passa a ser sempre `quantidade on-chain × cotação atual do token`, e a variação `valor de mercado − custo`. Falha de RPC ou de cotação nunca vira zero: mantém o último valor válido e sinaliza "atualizando".

### 3. Corrigir a data da posição
- Usar a data do registro de aporte (banco ou registro local). O fallback `positionFirstSeen` só aparece quando não existe nenhum registro, e nesse caso o card mostra "desde (aprox.)".

### 4. Corrigir o texto do card
- A nota do custo de entrada só aparece quando a variação é negativa **e** o aporte tem menos de 7 dias. Fora disso, mostrar a variação real (positiva ou negativa) sem nota.

### 5. Recuperar a posição atual do Crédito Privado Americano
- Reconstruir o registro do aporte de 08/08 a partir da quantidade de syrupUSDC on-chain e do histórico da transação, para o card voltar a mostrar investido, data e variação corretos.

### 6. Aplicar o mesmo padrão nos demais produtos
- Staking (bSOL/JitoSOL), Liquidez (Meteora) e Ouro passam a usar a mesma cadeia de custo em camadas, para nenhum card depender de uma única fonte.

## Detalhes técnicos

- Arquivos: `src/hooks/rwa/useMapleSyrup.ts`, `useOndoUsdyDR.ts`, `usePaxgGold.ts`, `useKaminoUsdc.ts`, `src/hooks/rwa/rwaPriceCache.ts`, novo `src/hooks/rwa/rwaCostBasis.ts`, `src/utils/positionFirstSeen.ts`, `src/components/earn/Posicoes.tsx`, `src/hooks/positions/usePositionsSnapshot.ts`, `src/hooks/useAlfredOperationExecutor.ts`.
- `rwaCostBasis.ts` centraliza a leitura/escrita do custo (banco + localStorage + preço observado) e é a única fonte usada pelos hooks.
- Cotações continuam vindo do `rwaPriceCache` (Jupiter, com persistência local), garantindo o mesmo número em "Minha Carteira", "Posições" e nas respostas do Alfred.
- Testes em `src/test/services/whaileOperations.test.ts`: variação correta com banco vazio, com RPC falhando e com cotação indisponível.

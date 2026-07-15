
## Objetivo

Substituir o protocolo por trás do **Dólar Rendendo** (hoje Kamino Lend USDC, com reservas capadas) por **Ondo USDY** — dólar tokenizado lastreado em Treasuries americanos de curto prazo (~4,5% a.a.). Isso separa claramente do "Emprestar/Pegar Emprestado" (que continua no Kamino) e reforça a narrativa de Renda Real (RWA de verdade, não lending DeFi).

Também limpar automaticamente o card fantasma de Dólar Rendendo que aparece sem saldo real.

## Por que Ondo USDY

- É RWA autêntico: cada USDY é lastreado ~1:1 em T-Bills + depósitos bancários custodiados.
- Yield distribuído por rebase do preço (USDY sobe frente ao USD ao longo do tempo), sem cToken/juros de pool.
- Já é o mesmo motor por trás da "Renda Fixa Americana" via `RwaOndoUsdySection`, então a integração on-chain já existe no projeto — só falta expor como produto separado "Dólar Rendendo" (com naming e copy próprios) usando **um asset key distinto** para não misturar posições.

## Escopo

### 1. Backend / Hook

Criar `src/hooks/rwa/useOndoUsdyDolarRendendo.ts` (ou reaproveitar `useOndoUsdy` parametrizando o asset key):

- Novo asset key: `ONDO-USDY-DR` (Dólar Rendendo), separado do `ONDO-USDY` da Renda Fixa Americana.
- Reusa build/redeem já existentes do Ondo (mint via swap USDC→USDY, resgate via USDY→USDC no Jupiter).
- Grava em `rwa_investments` com asset = `ONDO-USDY-DR`.
- APY exibido: 4,5% a.a. (indicativo, alinhado à taxa efetiva do USDY).

### 2. Componente do card

Atualizar `src/components/earn/rwa/DolarRendendoCard.tsx` (ou equivalente dentro de `RwaSection`) para:

- Consumir o novo hook Ondo em vez de `useKaminoUsdc`.
- Continuar exibindo saldo, APY, botões Investir/Resgatar com os modais atuais (`RwaInvestModal`, `RwaRedeemModal`).
- Copy do card: "Dólar Rendendo — Seu dólar rendendo com lastro em títulos do Tesouro dos EUA (Ondo USDY). ~4,5% a.a."

### 3. Aposentar rota Kamino do Dólar Rendendo

- `useKaminoUsdc` deixa de ser chamado pelo card do Dólar Rendendo.
- Mantemos o hook no código (para não quebrar histórico), mas o card não o usa mais. Kamino segue vivo em Emprestar/Pegar Emprestado.

### 4. Limpeza da posição fantasma

Dois níveis:

**a) Frontend defensivo** — em `useOndoUsdyDolarRendendo` (e também um patch idêntico em `useKaminoUsdc` para posições legadas):
- Se `refresh()` detecta saldo on-chain = 0 (USDY = 0 na wallet) E há linhas em `rwa_investments` para esse asset, deletar as linhas órfãs automaticamente e zerar cache.
- Só executa a limpeza depois que o fetch on-chain retornou com sucesso (não em erro/timeout — para não apagar dados quando o RPC falha).

**b) Migração de limpeza única** para varrer lixo já existente:
- Deletar de `rwa_investments` linhas com asset em (`KAMINO-USDC`, `KAMINO-SYRUPUSDC`) para carteiras cujo saldo on-chain reportado é 0. Como não temos como checar on-chain via SQL, a limpeza é feita client-side no primeiro `refresh` pós-deploy. **Não faremos SQL destrutivo em massa** — só limpeza reativa por carteira.

### 5. Alfred

- Atualizar prompt / mapeamento em `useAlfredOperationExecutor` para que "colocar X em dólar rendendo" execute o fluxo Ondo USDY-DR (não Kamino).
- Renda Fixa Americana continua apontando para USDY original — sem mudança.

## Detalhes técnicos

- **Asset key strategy**: `ONDO-USDY-DR` vs `ONDO-USDY` permite dois cards independentes usando o mesmo token subjacente. O saldo do card é a soma de `amount_usdc` filtrada por asset key — não pelo saldo bruto de USDY na wallet.
- **Trade-off**: como o saldo real de USDY na wallet é único, se o usuário tiver os dois produtos (Dólar Rendendo + Renda Fixa Americana) e sacar tudo de um, precisamos garantir que o resgate consome apenas a fração correspondente ao asset key (via Jupiter, com quantidade calculada pela soma DB do próprio asset key).
- **APY display**: hardcoded 4.5% no card, consistente com a taxa média das T-Bills refletida no rebase do USDY.
- **Sem novas tabelas**: `rwa_investments` já suporta qualquer asset key string.
- **Sem novos secrets**.

## Arquivos afetados

- `src/hooks/rwa/useOndoUsdyDolarRendendo.ts` (novo) — ou refactor de `useOndoUsdy` aceitando `assetKey` como parâmetro
- `src/components/earn/rwa/` — card do Dólar Rendendo passa a usar Ondo
- `src/hooks/useAlfredOperationExecutor.ts` — routing do Alfred
- `src/hooks/rwa/useKaminoUsdc.ts` — patch de auto-limpeza de posições fantasma (defensivo, mesmo sem uso ativo)

## Fora de escopo

- Não removeremos código do Kamino Lend USDC.
- Não mudaremos Emprestar/Pegar Emprestado.
- Não mexeremos em Renda Fixa Americana existente.

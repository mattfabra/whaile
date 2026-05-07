# Redesign da Home (apenas layout)

Mudança puramente visual em `src/pages/Index.tsx` e novos componentes de apresentação. Nenhum hook, contexto, fluxo de operação ou componente de outras telas será alterado. Header, cores, fontes e símbolos permanecem idênticos.

## Nova estrutura da Home

```text
┌─────────────────────────────────────┐
│ Header (inalterado)                 │
├─────────────────────────────────────┤
│ Alfred compacto (input + chips)     │
├─────────────────┬───────────────────┤
│ Portfolio Value │ Personal Portfolio│
├─────────────────┼───────────────────┤
│ Asset Distrib.  │ Posições Ativas   │
├─────────────────┴───────────────────┤
│  Carrossel (Swap/Staking/Liq/...)   │
└─────────────────────────────────────┘
```

## O que será reposicionado (componentes existentes)  
  
  
  
  
  
0,5. **Contexto:** Na tela Home, logo abaixo do header existente e acima do input do Alfred, adicionar uma saudação personalizada com resumo do portfolio.

**O que adicionar:**

Três linhas centralizadas na tela:

1. Saudação com nome e avatar do usuário — ex: "Boa tarde, Marcos 🦈" — fonte pequena, cor secundária
2. Valor total do portfolio em BRL em fonte grande e destaque — ex: "R$ 487,32"
3. Variação do dia em BRL e percentual — ex: "+R$ 8,42 hoje (+1.76%)" — verde se positivo, vermelho se negativo

**Fonte dos dados:**

- Nome e avatar: perfil salvo do usuário (já existe no sistema)
- Valor total do portfolio em BRL: já calculado e disponível no componente de Portfolio Value existente — apenas reutilizar
- Variação do dia: já disponível nos dados de preço existentes — apenas reutilizar
- Saudação (Bom dia/Boa tarde/Boa noite): baseada no horário local do usuário

**Regra absoluta:** Não criar nenhuma nova chamada de dados. Tudo vem de fontes que já existem no projeto. É apenas exibição visual de dados já disponíveis.  


1. **Alfred compacto (novo wrapper visual)**
  - Novo componente `AlfredCompactLauncher` apenas de UI: campo de texto com placeholder "Fale com o Alfred..." + as 5 pills já usadas hoje (`📊 Ver meu portfólio`, `💰 Meu rendimento`, `🔄 Trocar moedas`, `📈 Quero investir`, `❓ Produtos`).
  - Não implementa chat. Ao clicar/enviar, abre o `AlfredChat` existente disparando o mesmo evento que o FAB já usa hoje (custom event / state global do AlfredChat). As pills sempre permanecem visíveis.
  - O `AlfredChat` continua montado no fim da página exatamente como hoje (apenas o launcher flutuante pode ser ocultado se o compacto cobrir a função — a decidir abaixo).
2. **Grid 2x2 de widgets** — substitui o `MainBento` atual usando os mesmos componentes:
  - `PortfolioSummary` (Portfolio Value)
  - `PersonalPortfolio`
  - `AssetDistribution`
  - **Posições Ativas com rendimento acumulado**: reusar o componente já existente do Earm "My Positions" (ex.: `LendingBorrowPositionCards` + dados de `usePositionsSnapshot`). Usaremos um wrapper visual `HomeActivePositionsCard` que apenas renderiza um resumo compacto consumindo `usePositionsSnapshot` (hook já existente, sem alterações).
  - Os 4 ficam em `grid grid-cols-2 gap-3` no mobile e desktop. Cada card mantém seu conteúdo atual; só ajustamos paddings/altura para caberem lado a lado.
3. **Carrossel de acesso rápido**
  - Reutilizar `FeatureCarousel` existente (Swap, Staking, Liquidez, Renda Real, Lending & Borrow) abaixo do grid, centralizado (`mx-auto`, largura limitada). Sem mudanças na lógica do carrossel.

## Arquivos afetados

- **Editar** `src/pages/Index.tsx`: trocar `<MainBento />` por novo layout (Alfred compacto + grid 2x2 + carrossel). Manter `<Header />`, `OnboardingFlow`, `InsuranceOptions` Dialog e `<AlfredChat />`.
- **Criar** `src/components/home/AlfredCompactLauncher.tsx` (apresentação apenas; abre o AlfredChat existente).
- **Criar** `src/components/home/HomeGrid.tsx` (grid 2x2 com os 4 cards já existentes).
- **Criar** `src/components/home/HomeActivePositionsCard.tsx` (lê `usePositionsSnapshot` e mostra resumo — somente leitura).
- **Não alterar**: `MainBento.tsx` (deixado intacto caso outra tela use; ou removido apenas do Index), `PortfolioSummary`, `PersonalPortfolio`, `AssetDistribution`, `FeatureCarousel`, `AlfredChat`, hooks, contextos, edge functions.

## Detalhes técnicos

- O launcher compacto dispara o chat via o mesmo mecanismo já usado hoje para abrir o `AlfredChat` (estado interno do componente / evento). Validar lendo `AlfredChat.tsx` para escolher entre:
(a) custom event `window.dispatchEvent(new CustomEvent('alfred:open', { detail: { message } }))`, ou
(b) extrair um pequeno `useAlfredLauncher` apenas se o `AlfredChat` já expuser API. Se nenhum existir, a opção menos invasiva é adicionar listener de evento dentro do `AlfredChat` (única alteração permitida lá: ouvir um evento para abrir/pré-preencher input — sem mudar lógica de chat).
- O grid 2x2 usa apenas Tailwind/`Card`. Cada widget mantém sua própria fonte de dados (sem props novas).
- `HomeActivePositionsCard` consome `summary` de `usePositionsSnapshot` (já em uso no `PortfolioSummary`) — zero novo fetch.

## Riscos de quebrar funcionalidade

- **Baixo.** Componentes reposicionados continuam montados e recebendo os mesmos contextos (`WalletContext`, `UnifiedWalletContext`, `AuthContext`).
- Único ponto sensível: integração do launcher compacto com o `AlfredChat`. Mitigação: usar evento global e não tocar na lógica interna de mensagens/operações.
- Layout 2x2 em telas estreitas pode apertar gráficos (`PortfolioChartSection`, donut do `AssetDistribution`). Mitigação: reduzir alturas e esconder elementos secundários via `className`, sem mudar os componentes em si (passar via wrapper/`<div className="...">` em volta) — se necessário, aceitar quebra para `grid-cols-1` abaixo de um breakpoint pequeno.

## Fora do escopo

- Cores, fontes, ícones, header, qualquer hook/contexto, fluxos de operação, outras telas.
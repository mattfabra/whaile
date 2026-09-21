# Experiência desktop da Whaile sem alterar o mobile

## Objetivo
Fazer a Whaile aproveitar corretamente monitores e notebooks em todas as páginas oficiais, preservando exatamente a experiência atual em celulares e sem alterar operações, dados, validações ou integrações.

## Alterações
1. Criar uma estrutura visual compartilhada para desktop, ativada somente a partir de `md`/`lg`, com largura máxima, margens e espaçamento consistentes; abaixo desse ponto, as classes e dimensões móveis atuais permanecem intactas.
2. Adaptar o cabeçalho no computador para uma faixa horizontal compacta: marca à esquerda e todos os controles alinhados à direita, mantendo o cabeçalho móvel atual sem remover ou mudar nenhum botão.
3. Reorganizar a Home no desktop em duas áreas equilibradas, aproveitando a largura para saldo, chat, posições e ações; no mobile, manter a mesma ordem, largura e aparência atuais.
4. Ampliar e organizar as páginas principais no desktop:
   - Investir, Emprestar e Comprar Tokens com conteúdo central mais largo e colunas quando os próprios blocos permitirem.
   - Carteira, Adicionar fundos, Configurações e páginas auxiliares com largura adequada para leitura e formulários, sem esticar controles além do confortável.
   - Analytics, detalhes, documentos e páginas legais preservando seus layouts já responsivos, apenas alinhando-os ao mesmo espaço útil.
5. Revisar componentes compartilhados que hoje impõem largura de celular (`max-w-md`, coluna única e espaçamentos fixos), adicionando somente variantes responsivas de desktop.
6. Garantir que janelas, painéis e o chat flutuante continuem funcionando e não cubram conteúdo em telas grandes.

## Validação
- Comparar a Home e todas as rotas oficiais em 390 px para confirmar que o mobile não mudou.
- Testar as mesmas rotas em 1280 px e 1440 px para confirmar uso real da largura, alinhamento, ausência de cortes e leitura confortável.
- Verificar navegação, abertura dos painéis e principais estados sem executar operações financeiras.
- Rodar a checagem de tipos e os testes de apresentação relevantes.

## Limites técnicos
- Nenhuma mudança em Swap, Staking, Liquidez, Renda Real, Emprestar, assinatura, saldo, confirmação ou envio de transações.
- Nenhuma mudança de conteúdo, textos ou páginas oficiais.
- Todas as alterações serão restritas à apresentação responsiva e entrarão apenas nos breakpoints de computador.

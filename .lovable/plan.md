# Correções definitivas de retorno, modais e apresentação

## Objetivo
Corrigir os problemas relatados sem alterar preparação, assinatura, envio, confirmação ou registro de operações financeiras.

## Implementação
1. **Painéis com teclado no celular**
   - Corrigir a camada compartilhada dos painéis de Staking, Renda Real e Empréstimos para usar somente a área realmente visível acima do teclado.
   - Remover o deslocamento duplicado que hoje reduz a altura e ainda adiciona todo o teclado como espaço interno.
   - Manter cabeçalho e campo focado visíveis, com rolagem interna suave e sem lançar o conteúdo para fora da tela.

2. **Retorno direto à Home**
   - Fazer a Home aguardar a conclusão real da restauração da sessão e do perfil antes de decidir pelo onboarding.
   - Considerar o perfil autenticado como fonte principal e consultar a carteira apenas como recuperação.
   - Evitar que uma resposta lenta ou temporariamente vazia abra a etapa “Escrever nome” para quem já concluiu o cadastro.
   - Remover somente o aviso automático “Assinador da carteira indisponível”, preservando mensagens úteis em ações iniciadas pelo usuário.

3. **Rendimentos e patrimônio**
   - Conferir Staking, Liquidez, Farming, Renda Real e Empréstimos do dado lido até o total exibido.
   - Corrigir apenas inconsistências de leitura, agregação ou apresentação encontradas; não usar rendimento inventado como valor acumulado real.
   - Garantir que principal, valor atual e rendimento não sejam somados duas vezes.

4. **Home e chat**
   - Igualar a área visual de “Distribuição de Ativos” à de “Portfólio Pessoal”.
   - Aumentar a caixa de mensagem quando o chat estiver aberto e colocar microfone, modo voz e enviar dentro dela.
   - No estado fechado, mostrar somente o ícone de enviar.
   - Ajustar o avatar para o azul principal da Whaile.

5. **Gráficos de tokens**
   - Incluir no gráfico abaixo de “Receber” o título dinâmico “Resumo de [moeda] nos últimos 7 dias”, com quebra segura.
   - Ampliar horizontalmente o gráfico de “Pesquisar Tokens” no celular e no computador, mantendo proporção e legibilidade.

## Validação
- Reproduzir os painéis em viewport de iPhone e simular teclado aberto, confirmando campo e conteúdo visíveis.
- Validar retorno com sessão existente sem onboarding e sem o aviso removido.
- Conferir os cinco grupos de rendimento e o total sem executar transações.
- Conferir Home, chat aberto/fechado, avatar e gráficos em celular e computador.
- Rodar as verificações do projeto e revisar erros do navegador.

## Limite de segurança
Nenhuma função de investimento, resgate, empréstimo, swap, assinatura ou envio de transação será modificada.

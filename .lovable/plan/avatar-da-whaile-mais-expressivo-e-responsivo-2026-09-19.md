# Avatar da Whaile mais expressivo e responsivo

## O que será alterado
- Aumentar novamente o avatar no cabeçalho do chat, preservando o espaço das mensagens e dos controles.
- Corrigir o título visível para **“Whaile, seu co-piloto financeiro”**.
- Fazer os olhos acompanharem continuamente a posição do cursor em toda a tela no computador.
- Durante a digitação, direcionar os olhos para o campo/teclado abaixo do avatar e manter essa direção enquanto houver atividade.
- No celular, responder ao toque e ao arraste do dedo; durante o uso do teclado, manter o olhar para baixo mesmo sem cursor físico.
- Retomar o acompanhamento normal depois de uma pequena pausa na digitação.

## Como será feito
- Usar o controle de olhar nativo do Blobatar, mas remover o conflito atual entre o modo automático e os comandos manuais.
- Manter a última posição do ponteiro e alternar explicitamente entre os estados `cursor`, `digitando` e `repouso`.
- Tratar mouse, caneta e toque com eventos de ponteiro globais; a digitação terá prioridade temporária.
- Aumentar a distância percorrida pelos olhos dentro de um limite natural, para o movimento ficar perceptível sem deformar o avatar.

## Limites
- Nenhuma operação financeira, mensagem, integração ou fluxo do chat será alterado.
- O arquivo anexado será usado apenas como referência de interação; o visual e as cores atuais da Whaile serão preservados.

## Validação
- Conferir visualmente o chat aberto e o avatar retrátil no computador e em um iPhone.
- Testar olhar para esquerda, direita, cima e baixo, digitação contínua, toque e arraste.
- Confirmar que o título está correto e que o avatar maior não cobre mensagens ou botões.

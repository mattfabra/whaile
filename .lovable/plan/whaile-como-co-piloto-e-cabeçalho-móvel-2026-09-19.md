# Whaile como co-piloto e cabeçalho móvel

## Objetivo
Trocar a identidade visível do assistente de Alfred para Whaile, integrar o avatar Blobatar reativo e melhorar a distribuição dos botões no cabeçalho móvel, sem alterar operações financeiras, eventos internos ou integrações.

## Alterações
1. Instalar `blobatar` e `@blobatar/react` e criar um avatar reutilizável com o nome e a cor informados.
2. Substituir o ícone flutuante do chat pelo avatar, mantendo o mesmo clique para abrir; usar a reação nativa a mouse, toque e interação do pacote.
3. Exibir o avatar ao lado do título e trocar o texto para “Whaile, seu co-piloto financeiro” no chat embutido e flutuante.
4. Trocar todas as menções visíveis a Alfred por Whaile no site, WhatsApp, mensagens automáticas, acessibilidade e metadados.
5. Preservar nomes técnicos internos como eventos, hooks, funções, tabelas e endpoints `alfred-*`, evitando qualquer impacto no funcionamento existente.
6. Redistribuir os controles do cabeçalho móvel em toda a largura disponível, aumentando legibilidade e área de toque sem remover botões, permitir rolagem ou alterar suas ações.
7. Validar em viewport de iPhone e desktop: avatar reativo, abertura do chat, título, botões visíveis e ausência de cortes.

## Limites técnicos
- Nenhuma mudança em Swap, Staking, Liquidez, Renda Real, Emprestar, assinatura, envio ou confirmação.
- A mudança de nome é de apresentação e linguagem; contratos internos permanecem estáveis.
- O cabeçalho continuará fixo.

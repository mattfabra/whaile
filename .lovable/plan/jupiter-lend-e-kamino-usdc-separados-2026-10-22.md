# Jupiter Lend e Kamino USDC separados

## Auditoria concluída
- A tela atual de Dólar Rendendo usa Ondo USDY, embora preserve a chave antiga `kamino`. Há posições residuais Kamino em outros pontos. Nenhuma chave ou posição será reaproveitada para os novos produtos.
- O Kamino atual soma posições por carteira e moeda. Separar apenas os nomes faria os produtos compartilharem saldo e retirada, com risco de dupla contagem.
- A API KTX usada hoje não permite escolher uma obrigação específica. O SDK oficial Kamino permite obrigações distintas, mas precisamos identificar as obrigações legadas e validar a nova identidade antes de habilitar o produto.
- Jupiter Lend fornece USDC para rendimento DeFi. Não é Tesouro, crédito privado nem ativo do mundo real, apesar da categoria solicitada.

## 1. Jupiter Lend em Renda Real
- Criar card próprio, reutilizando os estilos atuais e identificando protocolo, USDC, rendimento variável e riscos de contrato, liquidez e USDC.
- Ajustar o texto introdutório da seção para não atribuir lastro em ativos reais ou resgate irrestrito ao Jupiter.
- Implementar depósito, leitura real das cotas e valor atual, retirada parcial e retirada total pelas cotas disponíveis.
- Mostrar “indisponível” quando taxa, rendimento ou leitura não forem confirmáveis; não transformar falhas em saldo zero.
- Mostrar revisão com ação, protocolo, ativo, quantia e custos antes da assinatura explícita.

## 2. Kamino Lending USDC em Empréstimos
- Identificar obrigações e reservas legadas sem modificar posições ou movimentar fundos.
- Usar uma obrigação distinta suportada pelo SDK oficial, validando que sua identidade não coincide com nenhuma posição antiga.
- Vincular depósito, consulta e retirada à mesma obrigação e à reserva efetiva, sem utilizar o saldo agregado do KTX.
- Manter o produto separado do Kamino legado, dos demais ativos Kamino e de Pegar emprestado.
- Não habilitar depósito ou retirada novos enquanto a separação real não estiver comprovada. Se a validação falhar, informar o impedimento, sem escolher outro mercado ou migrar posições.

## 3. Posições, portfólio e histórico
- Criar identidades novas por produto, carteira, rede, programa, mercado e contas da posição.
- Manter registros, histórico e chaves existentes intactos; registrar novas operações de forma independente.
- Contar cada posição uma única vez nos cards, totais, portfólio e informações do assistente. Excluir o token de cotas Jupiter do saldo livre quando seu valor já estiver na posição.
- Calcular rendimento observado somente com principal verificável e movimentações conhecidas, nunca por projeção de taxa.
- Atualizar carteira, posições e caches após confirmação, usando os eventos existentes.

## 4. Whaile Chat e WhatsApp
- Adicionar identidades explícitas ao catálogo e aos pedidos de depósito e retirada, preservando os aliases legados.
- Distinguir Jupiter Lend, novo Kamino Lending USDC, Kamino USDC legado e pegar emprestado com garantia.
- Perguntar qual produto quando houver ambiguidade, incluindo “Kamino USDC” e “emprestar USDC”.
- Abrir o mesmo fluxo de revisão da interface, sem assinatura automática; gerar um único comprovante após confirmação.
- Incluir novas posições nas consultas sem duplicidade.

## 5. Segurança e testes
- Tratar falta de saldo, ausência de posição, capacidade insuficiente de retirada, rejeição da carteira, falha do protocolo e indisponibilidade de leitura.
- Guardar assinatura e validade da transação enviada. Status incerto permanece pendente até reconciliação, impedindo uma operação duplicada.
- Testar valores inteiros, arredondamento, mints, identidades, separação legada/nova, cotas versus ativos, retiradas parcial/total, erros, carregamento e ambiguidade do chat.
- Testar o fluxo manual e iniciado pelo chat com mocks e simulações, sem enviar transações reais ou alterar fundos.
- Conferir a compilação automática e executar testes relevantes. Informar separadamente o que foi verificado e o que continuar bloqueado.

## Detalhes técnicos e verificações já realizadas
- Jupiter: SDK oficial `@jup-ag/lend@0.4.0`, import `@jup-ag/lend/earn`, mercado explícito `main`.
- USDC: `EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v`, 6 decimais.
- Cotas jlUSDC: `9BEcn9aPEmhSPbPQeFGjidRiEKki46fVQDyPpSQXPA2D`, 6 decimais; programa Earn `jup3YeL8QhtSx1e253b2FDvsMNC87fDrgQZivbrndc9`, lending ID 2.
- Via Helius: mints lidos, programa executável e vínculo do pool confirmados. Biblioteca carregou; builders de depósito, retirada parcial e resgate de cotas produziram instruções oficiais sem envio.
- Simulação sem assinatura: depósito retornou sem erro; retiradas retornaram conta não inicializada. Isso NÃO valida retirada de uma posição existente nem o fluxo completo.
- O leitor de saldo do SDK captura erros e retorna zero. A integração deverá usar leitura estrita das contas para distinguir ausência de posição de falha de consulta.
- Validar as declarações publicadas do SDK na compilação; há referências de exportação inconsistentes no pacote. Não mascarar erros com tipos inventados.
- Kamino: usar construtores oficiais com obrigação explícita, não KTX genérico. Isolamento permanece condicionado à inspeção e validação das contas legadas.
- Usar o assinador centralizado e RPC Helius existentes. Qualquer alteração necessária de estrutura de dados será submetida para aprovação, com permissões limitadas ao proprietário.
- Nenhuma operação financeira foi enviada, nenhum novo produto foi habilitado e os testes de aplicação ainda não foram executados.

## Fontes oficiais
- [Jupiter Earn SDK](https://github.com/jup-ag/jupiter-lend/blob/main/docs/earn/sdk.md)
- [Jupiter Earn](https://developers.jup.ag/docs/lend/earn)
- [Jupiter pools e taxas](https://api.jup.ag/lend/v1/earn/tokens)
- [Kamino KTX: esquema atual](https://api.kamino.finance/ktx/documentation/json)
- [Kamino: identidades de obrigação](https://github.com/Kamino-Finance/klend-sdk/blob/master/src/utils/ObligationType.ts)
- [Kamino: construtores de operações](https://github.com/Kamino-Finance/klend-sdk/blob/master/src/classes/action.ts)
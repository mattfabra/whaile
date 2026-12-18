# Swap e inglês completo (13/12)
- [ ] Organizar o drawer e a confirmação do Swap sem sobreposições, preservando animação, assinatura e execução
- [ ] Cobrir páginas, drawers, pop-ups, mensagens e chat em inglês, com retorno integral ao português e avisos de risco preservados

# Correções Project monitoring (08/12)
- [x] Converter valores ScaledUiAmount para unidades base no Envio e na cotação Jupiter, mantendo valores exibidos na escala UI; 24 testes aprovados, sem transações
- [x] Incluir Empréstimos no total e na contagem dos cartões de posições da Home; compilação geral limpa

# WhatsApp proativo e consentimento (02/12)
- [ ] Registrar aceite explícito com data/versão, aviso na entrada e mascote padrão
- [ ] Alertas somente com dados reais, opt-out “parar”, limite diário e resumo semanal em horário de Brasília
- [ ] Cobrir eventos patrimoniais, mercado, educação e proteção com evidência; não incluir lembrete fiscal
- [ ] Publicar, conferir agendamento/execuções e informar dependências reais de configuração

# Ajustes do chat (30/11)
- [x] Briefing após as mensagens; revisão USDY em Renda Real; nomes, liquidez e descrições factuais
- [x] Cotações reais MUx/SNDKx confirmadas: impacto fracionário correto; referência prescaled corrige falso bloqueio SNDKx (multiplicador 8), mantendo limites de proteção
- [x] Revisão fora do estado transitório de carregamento da carteira; altura estável na abertura; 36 testes aprovados
- [ ] Publicar textos informativos de alfred-chat: ferramenta de publicação falhou duas vezes com erro interno
- [ ] Conferência visual mobile/desktop: créditos esgotados; fluxo com carteira real também indisponível por autenticação externa

# Roadmap

## Carteira e banker pessoal (29/11)
- [x] Logos verificados de Jito/Jupiter/Kamino armazenados como assets e reutilizados em Minha Carteira, com fallback circular; operações de protocolos inalteradas
- [x] Precificação direta por mint para xStocks, fallback de cotação e última observação recente; SPCXx/SNDKx consultados ao vivo na Jupiter v3; soma integral por mint testada
- [x] Jupiter Lend reclassificado em Empréstimos no resumo e snapshots; card reorganizado para evitar colisões e exibir principal, rendimento e tempo ativo quando comprováveis
- [x] Principal e data reconstruídos dos registros confirmados já persistidos, verificando deltas reais e continuidade dos recibos; histórico incompleto permanece indisponível
- [x] Contexto compartilhado com Chat/WhatsApp e normalização de snapshots antigos; alfred-chat, whatsapp-webhook e morning-call publicados sem alterações de execução
- [x] Aviso de caixa removido da Home; briefing educativo no chat com caixa, concentração e rendimento comprovado, resultados reais somente com acompanhamento ativado
- [x] 112 testes em 10 arquivos aprovados, build OK e diff sem erros; nenhuma transação executada nem lógica Kamino alterada
- [ ] Conferência visual mobile e fluxo conectado: créditos esgotados antes da conferência visual; carteira real indisponível porque a autenticação do Supabase externo não pode ser fornecida neste ambiente. Continuar conferência visual quando houver créditos.

## Frentes patrimoniais e DCA (28/11)
- [x] Ler USDC canônico on-chain por carteira verificada nos alertas de queda, com conversão BRL observada e indisponibilidade explícita
- [x] Simular rendimento determinístico por valor, produto e prazo, com APY observado e atalho apenas de revisão
- [x] Responder composição dolarizada, cripto/ações e valorização com bases e cobertura explícitas
- [x] Mostrar briefing compacto na Home: variação existente de 24h e caixa ocioso > R$ 50, preservando o histórico
- [x] 69 testes locais e 2 testes Deno aprovados, incluindo cálculos, falhas de leitura e atalhos de revisão; build OK, sem transações
- [ ] Validar chat e alerta WhatsApp com carteira real: autenticação externa não gerenciável neste ambiente; créditos esgotados antes da conferência visual adicional

## Textos legais e institucionais (25/11)
- [x] Substituir integralmente /about, /terms e /privacy pelos textos aprovados, sem alterar o padrão visual
- [x] Criar /riscos e incluir seus links em Configurações e nos rodapés legais
- [x] Atualizar rodapés, dados societários e contato, removendo o e-mail antigo de todo o app
- [x] Atualizar lang, títulos, descrições, URLs e keywords em index.html
- [x] Verificar páginas, links, textos, meta tags, build e ausência do e-mail antigo, sem executar transações; quatro páginas e Configurações conferidas na prévia sem erros

## Cotação, xStocks e portfólio (23/11)
- [x] Cotação visual de SOL usa preço observado da fonte principal, cache interno recente ou Jupiter; sem preço, mostra indisponibilidade em vez de US$ 1. Simulação e posições não exibem conversões inventadas; handlers, builders, assinatura e limites inalterados
- [x] MUx e SNDKx com mints e 8 decimais aprovados no catálogo compartilhado e logos oficiais circulares; conhecimento alfred-chat publicado sem mudar contratos operacionais
- [x] Resumo P/L removido somente do Portfólio Pessoal; ativos mostram movimento estimado de mercado em 24h em BRL, ganhos verdes/perdas vermelhas, sem fabricar baseline; Home 24h BRL e % mantida
- [x] 68 testes aprovados em 7 arquivos; build OK; seletores reais isolados selecionaram MUx/SNDKx e carregaram logos circulares, celular sem overflow, ativos exibiram +R$ 59,50/-R$ 59,50 com dados controlados; prévia pública sem erros
- [ ] Conferir empréstimo e portfólio com carteira real e Safari físico: autenticação externa não gerenciável e aparelho indisponível neste ambiente; nenhuma transação executada

## Erro temporário 429 na prévia (22/11)
- [x] Leituras de APY tratam erros temporários sem lançar exceção, preservam a última leitura e compartilham pausa de 60s antes de tentar novamente; taxas e operações inalteradas
- [x] 10 testes específicos aprovados; build OK; navegador com respostas 429 não registrou exceção nem tela vazia, mostrou o acesso normal de usuário desconectado em desktop/mobile
- [ ] Conferir o estado autenticado que originou o relato: logs de runtime/rede não disponibilizados e autenticação externa não gerenciável no ambiente

## Ajustes aprovados (22/11)
- [x] P/L local da interface com custo interno registrado, referência explicitamente identificada do primeiro saldo observado e transferência de custo em swaps posteriores com assinatura verificada; não retrocalcular compras antigas pelo câmbio atual
- [x] Logos circulares, AAVE oficial e remoção dos ícones Info solicitados
- [x] Cache de sessão do chat por proprietário, sem reiniciar boas-vindas antes de carregar o histórico; confirmações e execução nunca restauradas pelo cache
- [x] Atualização por gesto silenciosa, datas 90D distintas e fallback real de candles Jupiter com timeout
- [x] Aviso de saldo insuficiente e bloqueio visual na confirmação de Emprestar, preservando contratos, callbacks e resgates de Kamino/Jupiter
- [x] 99 testes em 15 arquivos aprovados; build OK; Home pública desktop/mobile sem erros ou overflow; AAVE e AAPLx circulares carregadas; cache de mensagens com datas preservado após navegação
- [x] Corrigir falha anterior de exportação CommonJS de Buffer na prévia usando alias do polyfill existente, sem alterar SDKs ou operações
- [ ] Validar P/L, chat e empréstimos com carteira real e Safari físico: autenticação externa não gerenciável neste ambiente e aparelho indisponível; referências novas são locais por conta/carteira, não uma reconstrução fiscal de compras anteriores

## Rolagem e preferências do chat (20/11)
- [x] Remover alturas virtuais das mensagens e pausar animação dos olhos durante scroll/touchmove, retomando após 180ms sem eventos; histórico e operações preservados
- [x] Fixar preferências ao lado do mascote nos dois cabeçalhos, com alvo 44px, controles de memória, radar e olhar; radar dentro do painel, fora da lista de mensagens
- [x] Liberar quique nativo da Home preservando PullToRefresh e chat fixo
- [x] 19 testes aprovados e build OK; controles reais isolados conferidos desktop/mobile, sem overflow ou erros
- [ ] Conferir chat completo conectado e 60 FPS/quique no Safari físico: sessão externa não gerenciável e aparelho indisponível; falha anterior de Buffer corrigida em 22/11

## Clareza, números, memória e radar (19/11)
- [x] Linguagem simples e enquadramento neutro no prompt, sem alterar contratos de operação; alfred-chat publicado
- [x] Guard conservador de moedas, percentuais e quantidades pessoais contra snapshot antes de exibir/salvar; JSON operacional preservado e valores não comprováveis suprimidos
- [x] Preferências declaradas locais por conta, com origem/data, consulta e exclusão explícita no chat; sem inferência ou sincronização com WhatsApp
- [x] Radar opt-in no chat com sentimento real e notícias recentes de resultados de até três xStocks, sem calendário, notificações externas ou datas inventadas
- [x] 46 testes aprovados e build OK; salvar, consultar e limpar memória conferidos na interface isolada desktop/mobile, sem erros ou overflow
- [ ] Conferir respostas com conta/carteira real conectada e Safari físico: autenticação externa não gerenciável neste ambiente e aparelho indisponível

## Diagnóstico patrimonial determinístico (19/11)
- [x] Calcular composição, caixa ocioso e concentração sem preços inventados ou dupla contagem; valores parciais não geram percentuais
- [x] Integrar snapshot e publicação por carteira; preservar base de custo e operações
- [x] Injetar contexto numérico validado e postura informativa não prescritiva
- [x] Card de diagnóstico com atalhos de navegação e aviso fiscal condicional
- [x] 34 testes aprovados; card isolado conferido desktop/mobile com valores de teste, sem erros; alfred-chat publicado
- [ ] Validar diagnóstico e atalhos com conta real conectada e Safari no iPhone: sessão externa não gerenciável e aparelho indisponível

## Fluidez de rolagem do chat (19/11)
- [x] Remover medição global no scroll; medir ponteiro no RAF com intervalo de 120ms e invalidação por resize/pointerdown
- [x] Conter somente área rolável e mensagens concluídas; preservar streaming e janelas de confirmação fora do wrapper transformado
- [x] Comparar tipo/chave/símbolos dos cards sem serialização; 25 testes aprovados
- [x] Histórico isolado com 30 mensagens longas rolou 4000px sem medições do mascote, erros ou overflow em desktop/mobile
- [ ] Validar 60 FPS no Safari do iPhone com chat conectado: aparelho indisponível e sessão externa não gerenciável

## Mascote e visuais do chat (19/11)
- [x] Olhos esféricos com mola, perspectiva e piscar em RAF, pausados fora da tela
- [x] Gráfico interativo limpo com guia, ponto e períodos em pílula
- [x] Medo e Ganância com arco segmentado, dados históricos reais e gatilho de mercado geral; orientação informativa alfred-chat publicada
- [x] Remover contorno azul apenas do campo de digitação; 30 testes aprovados e visuais isolados conferidos com dados reais em desktop/mobile, sem erros ou overflow
- [ ] Conferir chat em conta conectada e Safari no iPhone físico: sessão externa não gerenciável e aparelho indisponível

## Carteira P/L e memória do chat (19/11)
- [x] Expor P/L comprovável no snapshot e cabeçalho, sem linhas individuais ou custos inventados; contexto alfred-chat publicado
- [x] Limitar histórico inicial e páginas a 30 mensagens; manter contexto recente separado e carregar anteriores por cursor
- [x] Revogar URLs TTS ao terminar/interromper/desmontar, abortar áudio pendente e desconectar nós/contextos; pausar mascote invisível e coalescer ponteiro por frame; memoizar mensagens
- [x] Testes locais de P/L, áudio, histórico, digitação e respostas aprovados; tela pública sem erros
- [x] Exibir P/L de referência aprovado em 22/11, identificado como estimado desde o primeiro saldo observado; custo de aquisição externo anterior continua desconhecido, sem inventar apuração fiscal
- [ ] Verificar conversa/carteira conectadas e reinício no iPhone físico: sessão externa não gerenciável neste ambiente e aparelho indisponível

## Ajustes visuais Home (18/11)
- [x] Cabeçalho flutuante com blur, pills estáveis e Solana sem fundo
- [x] Aproximar saldo do cabeçalho e impedir letras isoladas nos cartões, removendo folga do aviso vazio somente na Home
- [x] Logos diretos sem moldura e UNI/ONDO oficiais com fundo branco na imagem
- [x] Indicador estilo Apple ao atualizar e mascote no carregamento do gráfico
- [x] Oito testes de gesto/cálculos aprovados; Home pública conferida em desktop/mobile, pills com raio estável e sem erros
- [ ] Conferência em conta conectada/iPhone físico: sessão externa não gerenciável e aparelho indisponível

## Pesquisa, Swap fluido e corretoras (17/11)
- [x] Remover moldura duplicada e ampliar gráfico de pesquisa
- [x] Busca sempre para baixo, campo visível acima do teclado e lista com rolagem limitada
- [x] Pré-carregar Swap e adiar montagem pesada até terminar abertura, sem alterar confirmação/execução
- [x] Implementar conexão Coinbase/Binance por usuário com segredos criptografados, permissões restritas e saldos separados
- [x] Aplicar definição recebida: cada usuário fornece sua própria chave API (BYOK), sem credenciais compartilhadas
- [x] Interface isolada de corretoras no chat, mantendo os demais pedidos no fluxo original
- [ ] Habilitar compras de corretoras: prepare/approve bloqueados no servidor até validar contratos/permissões com contas de teste dos provedores, sem fundos reais
- [x] 29 testes locais e um teste Deno de criptografia aprovados; endpoint publicado rejeitou acesso sem autenticação com HTTP 401
- [x] Pesquisa pública conferida no celular com visualViewport simulado: campo a 12px do topo, dropdown abaixo limitado a 320px, seleção SOL e gráfico 220px sem moldura interna; nenhum erro de página e build OK
- [ ] Conferir conexão autenticada, permissões efetivas, saldos e 60 FPS em iPhone: autenticação externa indisponível e nenhum aparelho/conta de teste dos provedores disponível

## Animação dos valores da Home (17/11)
- [x] Substituir a roleta por AnimateNumber + NumberPuff no gráfico interativo e saldo principal, com prefixo estático e dados/cálculos preservados
- [x] Usar 180ms durante interação e 450ms ao soltar o gráfico; saldo principal em 450ms e movimento reduzido respeitado
- [x] 17 testes de cálculos/formatação aprovados e build OK; navegador com dados controlados confirmou dois valores sem NumberFlow, 180ms no arraste / 450ms ao soltar, sem erros, com imagens desktop/mobile
- [ ] Conferir em Home conectada e iPhone físico: autenticação externa não gerenciável neste ambiente e aparelho não disponível

## Lote animações, busca e saldo RWA (17/11)
- [x] Combinar roleta e puff no saldo interativo da Home, com R$ estático e NumberFlow numérico no saldo principal
- [x] Ativar puff durante interação e assentamento no gráfico de Pesquisar Tokens, preservando amostras reais
- [x] Adaptar resultados da busca ao visualViewport e permitir abertura acima do campo quando necessário
- [x] Bloquear confirmação RWA quando USDC estiver indisponível ou insuficiente, mantendo depósito existente; identidade por mint canônico
- [x] 23 testes aprovados, build OK; pesquisa pública mobile com teclado simulado conferida, último resultado selecionável, 7 animações blur durante arraste e 1 no assentamento, sem erros de página
- [ ] Conferir saldo Home/RWA em conta conectada e teclado de iPhone/PWA físico: autenticação externa não gerenciável e aparelho não disponível; testes locais usam dados controlados sem fundos reais

## Lote ZEC e mercado (16/11)
- [x] Cadastrar ZEC no Swap, preços, histórico e conhecimento/pré-cálculo da IA sem mudar execução
- [x] Compactar aviso do chat e ampliar gráfico com logo e números animados
- [x] Remover notícias inventadas e buscar notícias reais com fonte, data e link
- [x] Testes específicos aprovados (39 testes distintos); market-news, crypto-price-proxy e alfred-chat publicados. Histórico ZEC HTTP 200 com 169 amostras, notícias HTTP 200 com 8 matérias, chat HTTP 200 com streaming e DONE. Pesquisa Zcash e gráfico conferidos em desktop/mobile sem transações; build OK.
- [ ] Conferir aviso na Home autenticada e PWA/iPhone físico: autenticação externa não gerenciável neste ambiente; logo local usa fallback porque o servidor local não disponibiliza o CDN de assets.

- [x] Lote 09/11 implementado: fallback imediato somente em leituras Jupiter, retries de 1–2s, seletor sem consultas em massa e com todas as XSTOCKS, valuation global sequencial, Swap unificado do chat com ativo em Receber, gráfico amplo com preenchimento e mascote em espaço reservado acima do saldo. Build OK; 68 testes aprovados; TTWOx selecionado no Comprar Tokens em desktop/mobile, sem transações; operações e Kamino intactos.
- [ ] Confirmar publicação do jupiter-proxy do lote 09/11: ferramenta de deploy falhou com erro interno em três tentativas. Função atualmente publicada retornou HTTP 200 com cotação SOL/USDC, mas isso não comprova publicação do novo fallback.
- [ ] Validar lote 09/11 em conta conectada/iPhone físico: autenticação externa não gerenciável neste ambiente; MAX com saldo real, cartão do chat e gesto físico ainda não exercitados.

- [x] Lote 07/11: TTWOx e wNEAR, catálogo e respostas espaçadas, Home imóvel com mascote, primeira pausa Jupiter de 5s e debounce existente validado sem alterar runPriority, cartão do último ativo em foco e normalização/logs seguros de áudio. 54 testes específicos aprovados em 13 arquivos, build OK, quatro funções publicadas e chat retornou HTTP 200 com streaming. Suíte completa interrompida após 240s sem resultado final; sem transações
- [ ] Validar lote 07/11 no chat/Home autenticados e áudio real do WhatsApp em iPhone: sessão externa não disponível no navegador de testes e nenhum áudio de teste recebido; abertura do cartão/teclado e fluidez física não verificados

- [x] Otimizar expansão do chat sem remontar BorderBeam, remover offsets/scroll forçado dos drawers, mostrar skeleton da variação com estado indisponível após espera e priorizar/proteger logo AAVE; build OK e 34 testes específicos aprovados. Suíte completa interrompida por tempo, quatro falhas reproduzidas isoladamente em carteira/empréstimos não modificados. Conferência autenticada e teclado de iPhone físico indisponíveis

- [x] Desacoplar digitação do mascote do chat e memorizar WhaileAvatar; 7 testes aprovados, incluindo 80 alterações sem eventos, redesenho ou leitura de layout do mascote; build OK, BorderBeam, Kamino e operações manuais intactos. Fluidez em iPhone físico ainda não verificada

- [ ] Habilitar busca nativa do Claude junto de Tavily/Google News e verificar streaming; atualizar logo AAVE em alta definição conforme referência, sem alterar operações ou Kamino

- [x] Atualizar mints AAVE/LINK e adicionar XMR com logo oficial, histórico real e BRL existentes; 22 testes aprovados, build OK, seletor XMR conferido sem transações. Jupiter confirmou metadados/decimais das três moedas e cotações reais AAVE/LINK; histórico XMR retornou 289 pontos. Cotação XMR não confirmada: Jupiter respondeu 429. Logo conferido com arquivo oficial interceptado no localhost, que não serve o CDN de assets

- [ ] Atualizar conhecimento do Whaile sobre tokens curados e Jupiter Lend; conferir XRP, frescor do câmbio e cotações das operações sem movimentar fundos

- [x] Corrigir excesso de consultas Jupiter: espaçamento e coalescência de consultas concorrentes, pausa após 429, host público sem chave Jupiter e aviso recuperável; 47 testes aprovados, build OK, cotação real obtida e formulário conferido com 429 simulado sem erro não tratado; sem assinatura/envio e sem validação de carteira autenticada

- [x] Conferir gráfico de Comprar Tokens e cotações: removido histórico simulado, todas as atualizações publicadas sem limiar de 1%, polling 30s e horário real; gráfico e falha de histórico conferidos, duas cotações reais SOL/USDC em slots consecutivos, build OK e 49 testes aprovados; sem assinatura/envio
- Auditoria de operações: swap manual e chat buscam nova cotação ao confirmar; não atesta igualdade com valores da revisão nem frescor do câmbio salvo sem limite de idade, e chat autenticado/WhatsApp não foi exercitado nesta conferência

- [x] Calibrar cards da Home para 120px e ícones soltos de 24px no mobile/20px no desktop, preservando expansão; conferência da Home autenticada indisponível neste ambiente
- [x] Usar Whaile pensando nos seis carregamentos principais, preservar spinners de botões; build OK, 73 testes aprovados, mascote conferido no mobile/desktop e transição de validação de link testada sem transação

- [x] Ajustar proporções mobile e standalone, cards de 144px com ícones de 28px, chat de 56px e áreas seguras; mobile/desktop conferidos, build OK e 42 testes aprovados, sem alterar operações
- [ ] Conferir proporção no PWA instalado em aparelho real: navegador de testes não emula display-mode standalone; depende de conferência no aparelho

- [x] Remover card, montagem e referência de oferta Kamino JLP da aba Empréstimos, preservando confirmação e posições existentes fora dela
- [x] Padronizar Jupiter Lend com cartões e modal de Empréstimos, botão Emprestar agora e descrição simples; revisão e execução verificadas por testes locais
- [x] Registrar logo oficial ONDO e priorizar nos seletores sem alterar ONDO/USDY
- [x] Diagnosticar e corrigir apresentação de cotação AAVE/LINK sem inventar rotas; Jupiter retorna TOKEN_NOT_TRADABLE, aviso específico substitui erro genérico
- [x] Resolver falha atual da compilação; build OK e 31 testes aprovados sem movimentar fundos

- [x] Conferir Kamino USDC JLP: leitura pública on-chain confirma depósitos habilitados; entrada da revisão liberada sem remover bloqueios de assinatura por falha de consulta. Jupiter em Empréstimos, ambos no padrão existente; 49 testes aprovados e cartões conferidos no computador/celular
- [x] Ampliar orçamento de memória da compilação para o SDK Kamino; log posterior informa build OK

- [x] Conferir pedido de 22/10: Empréstimos atual oferece USDT e SOL; há USDC legado em Renda Real, agregado pelo KTX no mercado principal
- [x] Implementar Kamino USDC separado no mercado JLP aprovado, revisão dos riscos, assinatura e confirmação; nenhum fundo real nos testes
- [x] Auditar arquitetura e documentação oficial dos dois produtos; contratos Jupiter conferidos via Helius e instruções construídas sem envio
- [x] Implementar Jupiter Lend em Renda Real com leitura, revisão, assinatura, confirmação, histórico idempotente, posições e roteamento do chat; testes locais aprovados sem envio de transações
- [x] Validar Kamino USDC JLP com 46 testes locais: identidade isolada, builders scoped, resgate parcial/total, leitura, confirmação e bloqueio de repetição; totais separados do legado
- [ ] Verificar Kamino JLP na carteira conectada e WhatsApp ponta a ponta: autenticação externa indisponível no navegador de testes; nenhuma operação com fundos reais autorizada
- [x] Validar builders e regras Jupiter com testes locais, incluindo resgate parcial/total, precisão, falhas de leitura, simulação, assinatura rejeitada e bloqueio de repetição; sem fundos reais
- [ ] Verificar Jupiter na conta conectada e no WhatsApp de ponta a ponta: autenticação de navegador externa não gerenciável neste ambiente; nenhuma transação real autorizada ou enviada

- [x] Restaurar ícone de moeda no Swap vazio e corrigir variações reais de 24h de todas as xStocks, sem alterar operações; 45 testes aprovados, ícones e dados reais de Tesla/SpaceX conferidos, carteira conectada indisponível para verificação

- [x] Incluir XRP, ONDO, LINK, AVAX, AAVE e UNI no catálogo e seletor; conferir mints/decimais na Jupiter e testar parâmetros de cotação sem enviar transações
- [x] Confirmar rotas reais para LINK e AAVE: novos mints aprovados em 28/10 retornaram cotações reais USDC/LINK e USDC/AAVE na Jupiter, sem assinatura ou envio

- [x] Ajustar os modais de fundos com depósito direto, avisos do beta Pix, saldos e guia de saque externo, preservando integrações

- [x] Manter a experiência do celular na vertical, com proteção onde o navegador não permite travar orientação
- [x] Auditar e corrigir a variação abaixo do saldo total, sem alterar transações (estimativa de mercado em 24h, não lucro diário)

- [x] Investigar disponibilidade de Pix no fluxo Privy/MoonPay, sem alterar operações
- [x] Impedir hifenização automática dos textos em toda a plataforma
- [x] Remover o aviso de falha de atualização dos saldos, preservando cache e atualização

- [x] Manter o botão Enviar dentro da caixa do chat em Safari/mobile e impedir o zoom da página por pinça

- [x] Reforçar conferência de contas em BRL/USD/USDC no Whaile e mostrar aviso de IA acima do título do chat

- [x] Redesenhar Portfólio Pessoal e gráfico da Home com referência Phantom, em iPhone e computador, sem alterar dados ou operações
- [x] Impedir carregamento infinito do saldo total e dos tokens quando RPC, cotação ou posição auxiliar falhar
- [x] Fixar as pills do cabeçalho em uma linha rolável e remover o subtítulo
- [x] Levar o chat da Home ao rodapé e mostrar as sugestões ao expandir
- [x] Manter o fechar visível no chat aberto e alinhar perguntas rápidas em uma faixa rolável
- [x] Impedir que o cabeçalho cubra o painel Minha carteira no computador
- [x] Subir os cartões de operações para o espaço antes ocupado pelo chat
- [ ] Incorporar os arquivos licenciados da fonte F37 Zagma (regular e Bold): aguardando envio dos arquivos

- [x] Corrigir painéis móveis com teclado sem comprimir ou ocultar conteúdo
- [x] Evitar onboarding para usuário recorrente e remover aviso automático do assinador
- [x] Auditar e alinhar rendimentos de Staking, Liquidez, Farming, Renda Real e Empréstimos
- [x] Ajustar título de Distribuição de Ativos, chat, avatar e gráficos de tokens

- [ ] Corrigir vínculo da carteira Phantom no empréstimo sem alterar a operação financeira
- [ ] Fazer o fundo desfocar levemente em todos os painéis e janelas
- [ ] Otimizar integralmente a latência do Alfred no site e WhatsApp
  - [x] Medir o fluxo atual e localizar os gargalos
  - [ ] Reduzir o tempo até o primeiro texto sem perder precisão
  - [ ] Enxugar contexto, histórico e processamento duplicado
  - [ ] Adicionar métricas por etapa, modelo e tokens
  - [ ] Comparar latência antes e depois
- [x] Corrigir cotação do staking que encolhia o valor e zerava o rendimento
- [ ] Plano de capacidade e validação com novos usuários
  - [x] Teste de carga somente leitura (200 simultâneos: 0% erro, p95 270ms)
  - [ ] Blindar limites do banco e das funções, com aviso em 70% do teto
  - [ ] Funil de uso: entrou, conectou carteira, investiu, voltou em 7 dias
  - [ ] Rodada fechada com 30 pessoas e conversas individuais
  - [ ] Segunda rodada com 100 pessoas e abertura ampla depois
- [x] Rendimento do staking somado ao saldo total sem valor defasado em cache
- [ ] Validar fluxos sem executar operações financeiras reais
- [x] Aplicar abas animadas em Investir sem alterar conteúdo ou operações
- [x] Manter todos os controles do cabeçalho em uma linha no iPhone
- [x] Fixar o cabeçalho no topo e aplicar a animação fluida aos seus botões
- [x] Aplicar as abas animadas na página real de Emprestar
- [x] Exibir ícone e nome em todos os botões do cabeçalho no celular e computador
- [x] Mapear a capacidade e os riscos dos serviços externos para 30, 100 e 200 usuários
- [ ] Rodar carga autenticada somente de leitura em Supabase, Helius, Jupiter, Alfred, Tavily e Kamino
- [ ] Confirmar os planos ativos de Privy, Helius, Jupiter, Tavily e Z-API
- [ ] Corrigir a formatação progressiva das respostas do Alfred no site e WhatsApp
- [ ] Aplicar o efeito Response Stream às respostas do Alfred no site
- [ ] Validar o limite e a evolução possível da conversa por voz
- [x] Ampliar o avatar da Whaile, remover a moldura do atalho e fazê-lo reagir ao ponteiro e à digitação
- [x] Adaptar todas as páginas oficiais para desktop sem alterar o layout mobile ou operações

## Lote conformidade (nov/2026)
- [x] Termos, Privacidade, Sobre: e-mails, autocustódia, marcas, ramp, data
- [x] Exportar chave privada Privy
- [x] Avisos xStocks/USDY e disclaimer
- [x] Nomenclaturas
## Lote Home/Chat/RWA
- [x] Maple título "syrupUSDC emitido por MAPLE" com descrição original; textos "Criptomoedas e xStocks, via Jupiter"
- [x] Home: espaço topo 20-24px no mobile, overscroll iOS fluido
- [x] Cards no chat: comparativo, APYs, termômetro macro
- [ ] Cards no chat: carteira, simulador, notícia (aguardando pedido)
- [x] SlideToConfirm nos modais RWA investir/resgatar

# Ajustes 04/12
- [x] Saldos Token-2022 com multiplicador (SNDKx, NFLXx, CRWDx, SpaceX PreStocks)
- [x] Linha final dos gráficos sem corte
- [x] price-monitor: Jupiter Price v3 e marcar enviado só após OK da Z-API

## Rodada 17/12 (modelos, criptos, Swap V2)
- [x] Modelos da whaile IA: Haiku 5.5 e Sonnet 5.5 (thinking, effort, refusal, max_tokens, versão da API)
- [x] Criptos novas: TRX, SUI, ENA, RENDER (renomear RNDR)
- [x] UNI no endereço nativo, mantendo saldo e venda do endereço antigo
- [x] Aviso de liquidez baixa do AVAX no Swap (PT e EN)
- [x] Logos das criptos em HD
- [x] Swap V2 (Jupiter /swap/v2/order e /execute pelo servidor) só para ações e ETFs novos; resto no v1
- [x] 18 ações e ETFs novos (13 Backed, 5 Ondo) com nome original e logo oficial
- [x] Testes de cotação sem assinar, build, prints
- [x] Comprar e vender as 18 ações e ETFs novos pelo whaile Chat usando a rota Swap V2; resto do Chat no caminho atual
- [x] Ações (xStocks) que já existiam também na rota Swap V2 (tela e Chat); cestas, criptos, Renda Real, Liquidez e Kamino no v1
- [x] Minha carteira: logos das criptos em HD e logos originais das empresas nas ações
- [ ] Assinatura real de uma compra e venda pela rota V2 no celular: depende de carteira com saldo (não testado aqui)
- [ ] Suíte completa de testes trava em algum teste de tela antigo; chatHistory.test.ts falha sem relação com esta rodada

# Correções 18/12
- [x] Ações da Ondo só com USDC na tela (aviso claro, Comprar abre USDC → ação) e histórico de preço no gráfico
- [ ] Ativar no servidor o histórico das ações da Ondo e a regra do USDC na whaile IA (crypto-price-proxy e alfred-chat); aguarda o Matheus reconectar o Supabase
- [x] Card Investir abre Renda Real
- [x] Minha carteira: Preço de compra pelo histórico da blockchain
- [x] USDC Jupiter com descrição própria e taxa ao vivo

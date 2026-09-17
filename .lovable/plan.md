# Alfred mais rápido, Phantom corrigida e desfoque consistente

## Diagnóstico confirmado

### Alfred
- O site já recebe a resposta em streaming, mas o início fica bloqueado por esperas da carteira: até 6 s pela inicialização, 8 s pelo endereço e 5 s pelo saldo, em sequência.
- Perguntas comuns sobre saldo, carteira e ativos ainda forçam uma atualização completa antes de enviar a mensagem.
- Antes de chamar a IA, o servidor aguarda câmbio, banco, preços, ações tokenizadas, notícias e contexto do usuário. Uma chamada lenta segura todas as demais.
- O modelo atual é `google/gemini-2.5-flash`, adequado para conversa rápida; não há modelo de raciocínio pesado no fluxo normal.
- O bloco principal de instruções tem cerca de 62,6 mil caracteres e 849 linhas no código-fonte, aumentando o trabalho antes do primeiro texto.
- São reenviadas até 10 mensagens anteriores. O conteúdo estático e o dinâmico ainda podem ser separados melhor para favorecer cache.
- No WhatsApp, o servidor monta novamente o retrato da carteira e espera a resposta completa antes de enviar, pois o canal não exibe tokens individualmente.
- Medição de referência de uma pergunta simples: primeiro texto entre **2,81 s e 3,51 s**, com resposta completa entre **3,10 s e 3,85 s**. Em perguntas sobre carteira, as esperas anteriores podem elevar isso em vários segundos.
- Não há métricas completas por etapa, tokens e modelo, então hoje as variações de produção não ficam explicadas.

### Phantom
- A carteira externa era cadastrada em `user_wallets`, mas a tabela não tinha concessões de acesso pela API. A falha era silenciosa e o empréstimo chegava ao servidor sem o vínculo, causando “wallet does not match authenticated user”.
- A concessão mínima para contas autenticadas já foi aplicada. As regras de acesso continuam limitando cada pessoa às próprias carteiras.

### Desfoque
- O desfoque existe nos overlays, porém uma regra global força todo elemento com `role="dialog"` para outro contexto de empilhamento.
- A limpeza de overlays do Privy também é ampla demais e pode ocultar overlays legítimos da Whaile.

## Implementação

1. **Resposta imediata no site**
   - Iniciar a chamada do Alfred com o último retrato válido disponível.
   - Não aguardar atualizações secundárias de saldo quando já houver dados utilizáveis.
   - Manter atualização obrigatória apenas na etapa de confirmação de uma operação, sem tocar em preparação, assinatura ou envio.

2. **Servidor e IA**
   - Executar fontes independentes em paralelo e reutilizar caches existentes.
   - Separar consultas necessárias da pergunta atual das fontes secundárias.
   - Não bloquear perguntas simples com notícias, ações tokenizadas ou leituras desnecessárias.
   - Remover os timeouts artificiais do AI Gateway; manter streaming e cancelamento somente por ação explícita.
   - Manter `gemini-2.5-flash` para o fluxo normal e deixar tarefas complexas explicitamente roteáveis sem mudar ações financeiras.

3. **Prompt e histórico**
   - Preservar todas as regras funcionais e de segurança, eliminando repetições textuais.
   - Manter instruções estáticas primeiro e dados de usuário, página e mercado depois.
   - Reduzir o histórico enviado conforme o tipo de pergunta, preservando operações pendentes e contexto financeiro relevante.
   - Tornar respostas simples concisas por padrão, sem reduzir precisão.

4. **WhatsApp**
   - Reutilizar o retrato canônico mais recente e atualizar dados em paralelo quando necessário.
   - Evitar reconstruções duplicadas entre o WhatsApp e `alfred-chat`.
   - Preservar links seguros, recibos únicos, confirmações e mensagens atuais.

5. **Métricas**
   - Registrar duração de autenticação, carteira, câmbio, banco, preços, notícias, montagem do contexto, chamada ao modelo, TTFT, geração e total.
   - Registrar modelo/provider e estimativas de tokens de entrada e saída, sem incluir mensagens, carteira, telefone ou outros dados pessoais nos logs.

6. **Phantom e desfoque**
   - Fazer o cadastro da carteira retornar sucesso ou erro real, sem “sucesso silencioso”.
   - Confirmar o vínculo antes da preparação do empréstimo, mantendo a validação no servidor.
   - Restringir a limpeza do Privy apenas a elementos do próprio Privy.
   - Remover o conflito global de empilhamento e garantir blur leve nos overlays de janela, painel e alerta.

## Validação
- Medir novamente perguntas simples, de mercado e de carteira no site.
- Medir o tempo total de respostas equivalentes no WhatsApp.
- Comparar TTFT e tempo total antes/depois com várias amostras.
- Conferir streaming visível desde o primeiro trecho.
- Validar desfoque em celular e desktop.
- Validar o vínculo Phantom sem enviar transação financeira real.
- Executar verificações do projeto e das funções alteradas.

## Limites de segurança
- Não alterar valores, taxas, saldos, cotações finais, validações financeiras, instruções de transação, assinatura, envio ou confirmação on-chain.
- Dados frescos continuam obrigatórios antes de qualquer confirmação financeira.
- Nenhuma otimização pode expor carteira, telefone, histórico ou credenciais em logs.

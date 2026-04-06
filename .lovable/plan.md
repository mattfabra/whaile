
Plano: corrigir definitivamente o swap na tela e no Alfred

Diagnóstico confirmado
- O erro não está no botão, no modal nem na Privy.
- O 500 vem da edge function `jupiter-proxy`.
- Os logs mostram a causa exata:
  - falha de DNS para `https://quote-api.jup.ag/v6/...`
  - falha de DNS para `https://tokens.jup.ag/...`
- Isso quebra a cotação na origem. Como consequência:
  - Quick Trade não recebe quote
  - o modal de confirmação não consegue buscar a quote fresca
  - o Alfred falha ao executar o swap
- Importante: isso não é timeout. É erro de host/upstream.

Decisão
- Não voltar ao fluxo antigo.
- Manter a arquitetura atual: Frontend -> Supabase Edge Function -> Jupiter -> assinatura pela wallet.
- Corrigir o proxy para usar endpoints/hosts atuais e acessíveis no runtime do Supabase.

O que será corrigido

1. Corrigir `supabase/functions/jupiter-proxy/index.ts`
- Remover dependência de `quote-api.jup.ag/v6` e `tokens.jup.ag`.
- Migrar para endpoints atuais do Jupiter Swap API em host que já mostrou conectividade no edge runtime (`api.jup.ag`; com fallback para `lite-api.jup.ag` se necessário).
- Atualizar:
  - quote -> `/swap/v1/quote`
  - swap -> `/swap/v1/swap`
  - tokens -> `/tokens/v2/tag?query=verified`
- Adicionar timeout por chamada e tratamento explícito de erro de rede/DNS.
- Retornar erro estruturado com `endpoint`, `upstreamUrl`, `upstreamStatus` e mensagem real do upstream.
- Garantir CORS em todas as respostas, inclusive erro.

2. Ajustar `src/services/solana/jupiterService.ts`
- Atualizar o consumo do proxy para o novo contrato.
- Melhorar `callJupiterProxy` para extrair o corpo real do erro da edge function, em vez de mostrar só `Edge Function returned a non-2xx status code`.
- Fazer `getQuote()` propagar erro descritivo ao hook/UI, em vez de falhar silenciosamente com `null`.
- Manter o fallback de tokens conhecidos para SOL, USDT, USDC e principais ativos.

3. Ajustar `src/hooks/useJupiterSwap.ts`
- Quando a quote falhar, preencher `quoteError` com mensagem clara.
- Garantir estado consistente:
  - sem quote
  - botão desabilitado
  - mensagem visível ao usuário
- Preservar o comportamento atual de atualização automática da cotação.

4. Validar os 2 fluxos que já dependem do mesmo serviço
- `src/components/trading/quick-trade/TradingConfirmationDialog.tsx`
  - manter o padrão atual de buscar quote fresca no confirmar
  - ele deve voltar a funcionar assim que proxy + service forem corrigidos
- `src/hooks/useAlfredOperationExecutor.ts`
  - manter o uso do mesmo `jupiterService`
  - com o proxy corrigido, o Alfred passa a executar o mesmo fluxo real de swap

5. Hardening recomendado
- `supabase/functions/alfred-chat/index.ts`
  - atualizar a Price API de `/price/v2` para `/price/v3`
- Isso não é a causa do swap, mas elimina o 404 atual nos logs do Alfred e deixa o ambiente mais limpo/profissional.

Arquivos previstos
- `supabase/functions/jupiter-proxy/index.ts`
- `src/services/solana/jupiterService.ts`
- `src/hooks/useJupiterSwap.ts`
- opcional/recomendado: `supabase/functions/alfred-chat/index.ts`

Como vou validar depois da correção
1. Quick Trade
- selecionar SOL -> USDT
- digitar valor
- a cotação deve aparecer em até 10s
- o botão só deve habilitar com quote válida
- confirmar deve abrir assinatura e enviar a transação

2. Alfred
- pedir: `swap de 0.02 SOL para USDT`
- modal abre
- confirmar busca quote fresca
- assinatura abre
- chat retorna sucesso com hash/Solscan

3. Logs
- `jupiter-proxy` não pode mais registrar `dns error`
- deve registrar o novo upstream e resposta válida

Detalhes técnicos
- Há uma evidência forte de que `api.jup.ag` é alcançável no edge runtime, porque o `alfred-chat` conseguiu bater na Price API e recebeu 404.
- Ou seja: o problema não é “Jupiter inteiro bloqueado”; o problema é especificamente o host antigo usado pelo proxy atual.
- Por isso:
  - não precisamos voltar ao frontend direto
  - não precisamos de fila/background worker agora
  - a correção certa é atualizar o upstream do proxy e melhorar a propagação de erro

Resultado esperado
- O swap volta a funcionar na tela e no Alfred
- O usuário passa a ver erro claro se a cotação falhar
- O mesmo fluxo funciona no projeto publicado e no preview

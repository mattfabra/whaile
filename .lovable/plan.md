

# Plano: Corrigir o Swap definitivamente (Tela + Alfred)

## Diagnóstico confirmado

Testei o proxy `jupiter-proxy` diretamente e ele **funciona** — retorna status 200 com cotação real do Jupiter. O problema **não é** o proxy nem a API do Jupiter. Não precisa de API key do Jupiter (é pública).

### Problemas reais encontrados:

**1. Frontend `callJupiterProxy` não extrai o erro corretamente do Supabase SDK**

Quando `supabase.functions.invoke()` recebe um status não-2xx, o SDK do Supabase coloca o erro em `error` como um objeto `FunctionsHttpError`, mas os **dados da resposta** (o JSON real) ficam no `error.context` — não em `data`. O código atual tenta ler `data?.error` mas quando há erro HTTP, `data` pode ser `null`. Isso faz com que o erro genérico "Edge Function returned a non-2xx status code" seja propagado sem o detalhe real.

Porém, o proxy retorna 200 no teste direto. A hipótese mais provável é que **a edge function deployada está desatualizada** (ainda usando os endpoints v6 antigos). Precisamos garantir o redeploy.

**2. Na tela de swap: botão "Trocar" não faz nada**

O `handleConfirm` em `useSwapPanelState` (linha 151-168) bloqueia se:
- `fromCryptoPrice <= 0` ou `toCryptoPrice <= 0`
- `!jupiterQuote` (sem cotação)

Se a cotação falha silenciosamente (proxy antigo), `jupiterQuote` fica `null` e o botão fica permanentemente desabilitado. Isso é o comportamento correto de segurança, mas o usuário não vê feedback claro.

**3. Alfred: "Processando" infinito**

O fluxo `handleConfirm` → `execute(confirmationData)` → `executeSwap()` chama `jupiterService.getQuote()`. Se isso falha (proxy antigo ou erro de rede), o `executeSwap` faz throw. O `execute` no `finally` faz `setIsExecuting(false)`, e `confirmOperation(result)` é chamado. Isso deveria funcionar. O problema é provavelmente o proxy desatualizado.

## Causa raiz mais provável

**A edge function `jupiter-proxy` deployada ainda usa os endpoints antigos.** O código no repositório está correto (usa `api.jup.ag/swap/v1`), mas pode não ter sido deployado após a última edição. Precisamos fazer o **redeploy** da edge function.

## Plano de correção

### 1. Redeploy da edge function `jupiter-proxy`
Garantir que o código atual (com `api.jup.ag/swap/v1/quote`) esteja efetivamente deployado.

### 2. Melhorar error handling em `callJupiterProxy` (`jupiterService.ts`)
O `supabase.functions.invoke()` em versões recentes do SDK retorna o body em `data` mesmo com erros, mas em algumas versões o body do erro fica em `error.context.json()`. Precisamos lidar com ambos os casos:
- Tentar extrair de `data?.error`
- Se não, tentar `error.context?.json()` para pegar o body real
- Sempre logar o erro completo para debugging

### 3. Adicionar timeout visual no Alfred
Se a operação demorar mais de 30s, mostrar mensagem de timeout e parar o "Processando".

### 4. Feedback visual na tela de swap
Quando a cotação falhar, mostrar a mensagem de erro que já existe em `quoteError` de forma mais proeminente. O código já tem isso em `SwapActionSection`, então deve funcionar assim que o proxy estiver deployado corretamente.

## Arquivos alterados

1. **`src/services/solana/jupiterService.ts`** — melhorar `callJupiterProxy` para extrair erros do SDK corretamente
2. **`supabase/functions/jupiter-proxy/index.ts`** — redeploy (sem mudanças de código, já está correto)

## Resultado esperado

- Cotação aparece em ~2s na tela de swap
- Botão "Trocar" habilita quando cotação está disponível
- Alfred: confirmar executa o swap, mostra resultado ou erro claro
- Se Jupiter estiver fora do ar, mensagem clara aparece


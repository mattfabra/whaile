## Problema

O toast "Operação falhou: invalid or expired session" e o `401 Unauthorized` no `POST /functions/v1/kamino-ktx` são o mesmo bug.

O cliente `src/services/solana/kaminoKtx.ts` envia sempre `Authorization: Bearer <SUPABASE_ANON_KEY>` ao chamar a edge function. Só que dentro de `supabase/functions/kamino-ktx/index.ts` a `authenticate()` chama `supabase.auth.getUser(token)` — e como o token é a anon key (não um JWT de usuário), a validação falha e a função devolve `401 { error: "Invalid or expired session" }`. Isso rompe **qualquer** ação mutating de Kamino: Dólar Rendendo (invest/redeem), Investimento Protegido (parte Kamino), Emprestar, Pegar Emprestado — via UI e via Alfred.

Como só corrigir o header do fetch resolve o Renda Real / Dólar Rendendo, o escopo deste plano é apenas isso (sem tocar em lógica de negócio, UI, ou nos grids de posição — que já leem `rwa_investments` + obligation on-chain quando o depósito completa).

## Correção

### 1. `src/services/solana/kaminoKtx.ts`
Fazer `callKaminoKtx` buscar o access token da sessão Supabase antes de cada chamada e mandar no header, com fallback para a anon key só quando não houver sessão (para preservar o path público como `obligation` que ainda funciona sem usuário):

```ts
import { supabase } from '@/integrations/supabase/client';

async function getAccessToken(): Promise<string | undefined> {
  try {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token;
  } catch { return undefined; }
}
```

Dentro de `callKaminoKtx`, montar headers assim:

```ts
const token = await getAccessToken();
const bearer = token ?? SUPABASE_ANON_KEY;
headers: {
  'Content-Type': 'application/json',
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${bearer}`,
}
```

Isso alinha o cliente ao mesmo padrão de `alfredService.ts` e faz a edge function validar o JWT real do usuário logado no Privy/Supabase.

### 2. Erro mais claro quando não há sessão
Se `action` estiver em `['deposit','withdraw','borrow','repay']` e não houver access token, abortar antes do fetch com um erro amigável — `"Sessão expirada. Faça login novamente para continuar."` — em vez de deixar o servidor devolver 401 genérico. Isso melhora a UX em Alfred e no modal manual.

### 3. Nenhuma outra mudança
- Não mexer em `useKaminoUsdc.ts` — ele já grava em `rwa_investments` após sucesso e dispara `portfolio-updated`, o que atualiza os grids "Posições Ativas" e "Minhas Posições" (via `usePositionsSnapshot`).
- Não mexer na edge function `kamino-ktx` — a validação já está correta.
- Não mexer no Alfred — o executor usa `buildKaminoDeposit`/`sendSignedTx` do mesmo módulo, então herda o fix.

## Verificação

Após aplicar:
1. Confirmar `.env` tem sessão Supabase ativa (usuário logado).
2. Testar Dólar Rendendo manualmente: modal → Confirmar → assinar no Privy → aguardar tx → checar que aparece em "Minhas Posições".
3. Testar via Alfred: "quero investir 10 reais em dolar rendendo" → confirmar → mesma verificação.
4. Confirmar console não tem mais `401` no endpoint `kamino-ktx`.

## Arquivos afetados
- `src/services/solana/kaminoKtx.ts` (único arquivo modificado)

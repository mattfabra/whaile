## Você está certo

O endereço `3rYu1hVgeEGjmsoAcKfd3FS7KpJ77K9YMhZ7AHDv4RN2` é um endereço Solana **válido**: tem 44 caracteres, todos dentro do alfabeto base58 (sem `0`, `O`, `I`, `l`). O Alfred errou.

## Causa

No prompt de `supabase/functions/alfred-chat/index.ts` (linhas 1200-1225), o fluxo de transferência instrui o **LLM** a validar o base58 "no olho" antes de aceitar o endereço. LLMs são péssimos em contar caracteres e checar alfabetos — falsos negativos como esse são inevitáveis.

Enquanto isso, `src/services/solana/solanaTransferService.ts` e `src/hooks/useAlfredOperationExecutor.ts` (linha 928) já fazem a validação **determinística** via `isValidSolanaAddress()` com regex + `new PublicKey()`. Ou seja, a validação real existe — a do prompt é redundante e prejudicial.

## Correção

Editar apenas o prompt do Alfred em `supabase/functions/alfred-chat/index.ts` (bloco "TRANSFERÊNCIA PARA ENDEREÇO EXTERNO"):

1. **Remover** a instrução de validar base58 "no olho" e a mensagem "Esse endereço não parece válido para Solana."
2. Manter apenas uma sanidade mínima: se o endereço tiver menos de 32 ou mais de 44 caracteres, pedir para reenviar. Qualquer coisa dentro dessa faixa segue para o Passo 1 (aviso ⚠️) e depois para o JSON de confirmação.
3. A validação real continua acontecendo no cliente (`isValidSolanaAddress` no executor) — se ainda assim for inválido, o usuário recebe o erro correto vindo do próprio transfer service, não um chute do LLM.

Nenhuma outra alteração: fluxo de 2 passos, formato do JSON, avisos de irreversibilidade e confirmação continuam iguais.

## Arquivos afetados

- `supabase/functions/alfred-chat/index.ts` (só o trecho do prompt de transferência)

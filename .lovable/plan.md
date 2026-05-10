## Diagnóstico

Tracei o ciclo do toast "Enviando à rede Solana...":

1. `useTransactionToast.start()` chama `toast.loading("Enviando à rede Solana...", { duration: Infinity })` — **deixa o sonner gerar o id**, devolve esse id.
2. `HomeAlfredChat.handleConfirm` (e `AlfredChat.handleConfirm`) guarda esse id em `progressToastId` no escopo da chamada.
3. Quando a tx confirma, chama `txToast.confirm(progressToastId, sig, "...")`, que faz `toast.success(msg, { id: progressToastId })` — atualiza o loading no lugar.

**Por que falha na 2ª operação**: o padrão "deixar o sonner gerar o id e depois atualizar com `{ id }`" é frágil quando combinado com `duration: Infinity` em chamadas sequenciais rápidas. Cenários observados em sonner 1.5:

- Se o toast de sucesso da op1 (ainda visível com `duration: 8000`) e o `toast.loading` da op2 são criados em janelas próximas, o `toast.success({ id: idDoLoadingDaOp2 })` chamado depois às vezes **cria um novo toast** em vez de atualizar — porque o sonner internamente já moveu o id para outro slot. O loading com `duration: Infinity` fica órfão.
- Mais importante: como o id da op1 e o id da op2 são gerados pela mesma sequência incremental do sonner, **se algum dos handlers da op1 chamar `toast.dismiss(idAntigo)` tarde** (ex.: callback de confirmação on-chain que continua rodando em background depois do `setIsExecuting(false)` no `onSignatureSent`), o dismiss pode atingir o id que agora pertence ao loading da op2, deixando-o sem referência.

A confirmação on-chain do swap/staking continua em background **depois** que `onSignatureSent` libera o `isExecuting` — exatamente o cenário que abre janela para essa colisão.

## Correção

Tirar o sonner da escolha do id. Gerar um id próprio único por operação e passá-lo explicitamente em **todas** as chamadas de `toast.*`. Sonner respeita ids customizados e nunca os recicla entre operações distintas.

### Arquivo único a tocar: `src/hooks/useTransactionToast.ts`

Mudanças:

1. `start(label)` passa a aceitar um id opcional. Se não vier, gera `crypto.randomUUID()`. Chama `toast.loading(msg, { id: novoId, duration: Infinity })` e devolve esse id.
2. `confirm(toastId, ...)` faz **dois passos** em vez de tentar atualizar: `toast.dismiss(toastId)` e em seguida `toast.success(...)` **sem reutilizar o id** (id novo para o success). Isso garante que o loading some, independente do estado interno do sonner.
3. `fail(toastId, ...)` mesma lógica: `toast.dismiss(toastId)` + `toast.error(...)` com id novo.
4. `dismiss(toastId)` continua igual.

Resultado: cada operação tem seu id próprio (UUID v4), nunca colidindo com ids de outra operação. O loading sempre é dismissado antes de mostrar success/error, garantindo que nunca fica órfão.

### Arquivos consumidores: `src/components/home/HomeAlfredChat.tsx` e `src/components/alfred/AlfredChat.tsx`

**Mudança mínima**: gerar o id ANTES de chamar `txToast.start`, no início de `handleConfirm`, e passá-lo explicitamente. Isso garante que o id existe no escopo local desde o primeiro instante e não depende do retorno do `start()`.

```ts
const handleConfirm = async () => {
  if (!confirmationData) return;
  const progressToastId = crypto.randomUUID();   // id local, único, definitivo
  let toastResolved = false;
  let capturedSignature: string | undefined;

  const handleSignatureSent = (sig: string) => {
    capturedSignature = sig;
    txToast.start("Enviando à rede Solana", progressToastId);
    dismissConfirmation();
  };
  // resto igual; sempre passar progressToastId nas chamadas de confirm/fail/dismiss
};
```

Resto do corpo (`try/catch/finally`, branches success/timeout/fail, `confirmOperation(result)`) **fica idêntico**.

## O que NÃO muda

- Nenhuma lógica de `useAlfredOperationExecutor`, Jupiter, staking, Privy, assinatura, RPC ou envio de tx.
- Nenhuma alteração em `confirmOperation`, `dismissConfirmation`, modal, ou `isExecuting`.
- Nenhuma mudança em outras partes do app que usem toasts genéricos (sonner direto continua funcionando como antes).

## Resposta direta às suas perguntas

- **Como o toastId é gerado e armazenado?** Hoje: gerado pelo sonner dentro de `txToast.start()` e devolvido. Armazenado em `let progressToastId` local em `handleConfirm` (escopo correto, fresh por operação). O problema **não é o JavaScript reaproveitando a variável** — é o sonner internamente reciclando ids quando `duration: Infinity` + chamadas sequenciais rápidas + dismisses tardios da op anterior se cruzam.
- **Conserto**: passar a controlar o id nós mesmos (UUID), e usar **dismiss + novo toast** em vez de update in-place — eliminando completamente a janela de colisão.

## Arquivos a tocar

1. `src/hooks/useTransactionToast.ts` — aceitar id customizado em `start`; usar dismiss+create em `confirm`/`fail`.
2. `src/components/home/HomeAlfredChat.tsx` — gerar UUID local e passar para `txToast.start`.
3. `src/components/alfred/AlfredChat.tsx` — mesma mudança.

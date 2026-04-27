## Diagnóstico

O aviso:

```text
[useMeteoraLiquidity] discovery watchdog fired — releasing UI (preserving positions)
```

não parece ser a causa do erro de assinatura. Ele só libera o loading da descoberta de posições quando o RPC demora; as posições continuam preservadas.

O erro real continua vindo de `src/services/solana/signTransaction.ts` (`throwPrivyNotReady`). Isso indica que o fluxo atual de resgate ainda assina por um helper manual (`signLegacyTransaction`) que tenta resolver `wallet.provider`, `wallet.getProvider()` ou `window.solana` diretamente. Esse caminho é frágil para Privy MPC.

O projeto já tem a arquitetura correta documentada e implementada em `src/hooks/useSolanaSign.ts`: usar `@privy-io/react-auth/solana` com `useSignTransaction`, que é o caminho oficial do Privy para Solana.

## Plano de correção

### 1. Trocar o signer do resgate de liquidez para o hook oficial

Em `src/hooks/useMeteoraLiquidity.ts`:

- Importar `useSolanaSign`.
- Usar `signLegacyTx` do hook.
- Criar um callback local para o Meteora:

```ts
const signForMeteora = useCallback(
  async (tx: Transaction) => signLegacyTx(tx, address ?? undefined),
  [signLegacyTx, address]
);
```

- Passar `signForMeteora` para `addLiquidityToPool` e `removeLiquidityFromPool` em vez de `signTransaction` vindo do `useUnifiedWallet`.

### 2. Manter o botão baseado em readiness simples

Em `Posicoes.tsx`, manter o botão habilitado por:

```ts
!!address && typeof signTransaction === 'function'
```

Mas o clique passará pelo `useMeteoraLiquidity`, que usará o signer oficial do Privy Solana internamente.

### 3. Não mexer em `meteoraLiquidity.ts`

`removeLiquidityFromPool` já está correto no ponto principal: recebe uma função de assinatura por parâmetro e chama apenas essa função.

### 4. Remover dependência do helper manual neste fluxo

Não precisamos corrigir mais `signTransaction.ts` para este caso. Ele pode continuar existindo para compatibilidade, mas o resgate Meteora deve parar de depender dele.

### 5. Limpeza depois da validação

Após confirmar que o modal de assinatura abre e a transação prossegue:

- Remover os logs `[DEBUG hook withdraw]`, `[DEBUG withdraw->service]` e `[DEBUG Posicoes click]`.
- Manter apenas logs úteis de erro/sucesso.

## Resultado esperado

- Clique em “Resgatar tudo” chama `useSolanaSign.signLegacyTx`.
- Privy recebe a wallet correta via hook oficial `useSignTransaction`.
- O erro `ThrowPrivyNotReady` deixa de aparecer nesse fluxo.
- O watchdog pode continuar aparecendo em RPC lento, mas não bloqueia assinatura nem resgate.
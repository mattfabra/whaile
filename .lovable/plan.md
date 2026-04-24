# Corrigir assinatura perdida da posição na Meteora

## Diagnóstico (confirmado pela leitura dos arquivos)

A chave `GmG3JPi7XLhWU7stdYYhQj8yWf7RADS6QdN2XtdibkY6` que aparece no erro **não é a Whaile Wallet** — é o `positionKeypair.publicKey` gerado em `meteoraLiquidity.ts` linha 415 via `Keypair.generate()`. Cada nova tentativa cria uma chave nova, por isso muda a cada erro.

A `feePayer` da transação está correta: vem de `walletAddress` (sua Privy `3rYu...4RN2`), passada por `useMeteoraLiquidity` a partir de `useUnifiedWallet().address`, que respeita a política de exclusão mútua (Privy primeiro).

O problema real: o `positionKeypair` precisa **co-assinar** a tx (System Program exige assinatura de quem cria a conta). O fluxo atual:

1. `tx.partialSign(positionKeypair)` preenche o slot da posição.
2. A tx vai pra `signLegacyTx` (Privy) para o usuário assinar como feePayer.
3. Privy serializa/deserializa a tx, perdendo a assinatura parcial da posição.
4. `useSolanaSign` tenta restaurar via snapshot, mas a restauração não está sendo efetiva (o `serialize()` em meteoraLiquidity linha 491 ainda falha com "Missing signature").

## Correção

Mover a re-assinatura da posição para **depois** do retorno da Privy, dentro da própria `addLiquidityToPool`, onde o `positionKeypair` original (com chave privada) está em escopo. Isso elimina toda dependência de snapshot/replay no `useSolanaSign`.

### Mudança em `src/services/solana/meteoraLiquidity.ts`

No loop `for (const tx of transactions)` (linhas 455–505):

- Continuar fazendo `tx.partialSign(positionKeypair)` antes de chamar `signTransaction(tx)` (necessário para a Privy ver o slot esperado).
- **Após** receber `signedTx` da Privy, verificar se o slot da posição está zerado. Se estiver, chamar `signedTx.partialSign(positionKeypair)` de novo para re-aplicar a assinatura usando a chave privada local.
- Só então serializar e enviar.

Isso é determinístico: temos a chave privada do `positionKeypair` localmente, então podemos sempre re-assinar.

### Mudança em `src/hooks/useSolanaSign.ts`

A lógica de snapshot/replay introduzida anteriormente continua útil como defesa, mas removeremos a validação final que aborta quando uma sig parcial está faltando — passa a ser responsabilidade do chamador (Meteora) re-assinar com seus próprios keypairs. Mantemos apenas a validação do feePayer.

## Escopo

Tocaremos apenas:
- `src/services/solana/meteoraLiquidity.ts > addLiquidityToPool` (re-assinar com `positionKeypair` depois da Privy)
- `src/hooks/useSolanaSign.ts > signLegacyTx` (afrouxar validação de co-signers)

Sem mudanças em: withdraw, swaps, staking, farming, lending, Alfred, UnifiedWalletContext.

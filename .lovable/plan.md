## Problema

Novo erro ao adicionar liquidez no Meteora:

```
Missing signature for public key [4aXkGVRLhjQ7XRpBYYjXgr121VUpqbYVoNtNRmypkisp]
```

Essa chave é o **`positionKeypair`** que geramos em `meteoraLiquidity.ts` (`Keypair.generate()`). Cada execução gera uma chave diferente — por isso mudou em relação ao erro anterior (`GmG3...`).

## Causa raiz

O fluxo atual decide se precisa assinar com `positionKeypair` consultando `tx.signatures.some(...)` **antes** da transação ser compilada. Nesse momento o array `signatures` ainda não está totalmente populado — o web3.js só preenche os slots de signers quando `compileMessage()` é chamado (geralmente durante `serialize`/`partialSign` do wallet).

Resultado: `needsPositionSig` retorna `false` para a transação principal, pulamos o `partialSign(positionKeypair)`, e quando a Privy serializa a transação ela falha porque o slot do position keypair fica zerado.

Adicionalmente, a SDK do Meteora pode retornar **múltiplas transações** (pre-instructions + main + post-instructions). A `position` só é signer da tx principal — mas a detecção atual é frágil entre as txs.

## Correção

### `src/services/solana/meteoraLiquidity.ts` — função `addLiquidityToPool`

Substituir a heurística `tx.signatures.some(...)` por uma tentativa direta de `partialSign`, encapsulada em try/catch (o web3.js lança se a chave não for signer da mensagem — esse comportamento é esperado e seguro):

```ts
for (const tx of transactions) {
  tx.recentBlockhash = blockhash;
  tx.feePayer = userPubkey;

  // Tenta co-assinar com positionKeypair em TODA tx.
  // partialSign lança silenciosamente se a chave não é signer — capturamos.
  let positionSignedHere = false;
  try {
    tx.partialSign(positionKeypair);
    positionSignedHere = true;
  } catch {
    // positionKeypair não é signer dessa tx — ok, segue.
  }

  const signedTx = await signTransaction(tx);

  // Reaplica localmente se Privy descartou (sempre que assinamos antes).
  if (positionSignedHere) {
    const slot = signedTx.signatures.find(s => s.publicKey.equals(positionKeypair.publicKey));
    const isMissing = !slot?.signature || slot.signature.every(b => b === 0);
    if (isMissing) {
      signedTx.partialSign(positionKeypair);
    }
  }

  const rawTx = signedTx.serialize();
  // ...envia
}
```

Isso garante que:
1. A assinatura do `positionKeypair` sempre será aplicada quando ele realmente for signer (sem depender de inspeção prematura de `tx.signatures`).
2. Se a Privy descartar essa assinatura no round-trip, reaplicamos localmente — temos o keypair em escopo.
3. Transações onde `position` não é signer (pre/post) continuam funcionando sem alteração.

Os logs defensivos atuais (`signatures BEFORE/AFTER wallet sign`) são preservados para diagnóstico.

### `src/hooks/useSolanaSign.ts`

Sem mudanças adicionais. O snapshot de partial sigs já implementado continua sendo defesa secundária para outros co-signers que possam aparecer em fluxos futuros.

## Resultado esperado

- O depósito de liquidez no Meteora completa sem erro de "Missing signature".
- Funciona tanto para pools que retornam uma única transação quanto múltiplas (pre-tx + main).
- Nenhum impacto em outros módulos (Staking, Farming, Swap) que usam `useSolanaSign` separadamente.

Após aprovação, aplicaremos somente a alteração descrita em `addLiquidityToPool` (≈10 linhas).


## Correção: erro `o.slice is not a function` + raiz do "Missing signature 1111...112"

### Diagnóstico real

Dois bugs encadeados, cada correção quebrou a outra:

**Bug atual (`o.slice is not a function`)**: na última edição passei o objeto `Transaction` direto para `signTransaction({ transaction: tx as any })`. O hook `useSignTransaction` do `@privy-io/react-auth/solana` espera **`Uint8Array` serializado**, não o objeto. Internamente Privy chama `.slice()` nos bytes e quebra quando recebe objeto.

**Bug original ("Missing signature 1111...112")**: NÃO era o serialize com `requireAllSignatures:false`. A causa real é que `dlmm.initializePositionAndAddLiquidityByStrategy` usa `positionPubKey: PublicKey.unique()` — a conta da posição precisa ser **co-signer** (assina como criadora da conta via System Program). O SDK da Meteora normalmente faz `tx.partialSign(positionKeypair)` internamente, mas no fluxo atual estamos passando `PublicKey.unique()` (só pubkey, sem keypair correspondente), então a assinatura da posição NUNCA é gerada. O slot fica zerado → vira `1111...112` → falha.

### Solução

#### 1) Reverter `signLegacyTx` para passar bytes serializados (corrige `o.slice`)

Em `useSolanaSign.ts > signLegacyTx`, voltar a serializar a tx antes de passar pro Privy — esse é o formato correto do SDK. Mantém os bytes com signer slot preservado:

```ts
const serialized = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
const result = await signTransaction({
  transaction: serialized,
  wallet: wallet as any,
});
```

#### 2) Corrigir a criação da posição Meteora (corrige raiz do "Missing signature")

Em `src/services/solana/meteoraLiquidity.ts > addLiquidityToPool`, gerar um **`Keypair` real** para a posição (não `PublicKey.unique()`), passar `positionPubKey: positionKeypair.publicKey` para o SDK, e fazer `tx.partialSign(positionKeypair)` em CADA transação retornada pelo SDK ANTES de mandar para o usuário assinar:

```ts
import { Keypair } from '@solana/web3.js';

const positionKeypair = Keypair.generate();

const createPositionTx = await dlmmPool.initializePositionAndAddLiquidityByStrategy({
  positionPubKey: positionKeypair.publicKey,  // pubkey do keypair real
  user: userPubkey,
  totalXAmount: amountALamports,
  totalYAmount: amountBLamports,
  strategy: { maxBinId, minBinId, strategyType: StrategyType.Spot },
});

// ... dentro do loop de transactions, ANTES do signTransaction(tx) do usuário:
for (const tx of transactions) {
  tx.recentBlockhash = blockhash;
  tx.feePayer = userPubkey;

  // Co-assinar com a keypair da posição se ela for signer requerido
  const needsPositionSig = tx.signatures.some(s => 
    s.publicKey.equals(positionKeypair.publicKey)
  );
  if (needsPositionSig) {
    tx.partialSign(positionKeypair);
  }

  const signedTx = await signTransaction(tx); // usuário assina por último
  // ... resto igual
}
```

Isso preenche o slot do signer da posição com assinatura real, evitando que vire `1111...112`.

#### 3) Manter validação defensiva em `signLegacyTx`

A checagem do `feePayer` adicionada na última iteração fica — protege contra Privy retornar assinatura zerada (não foi a causa, mas é defesa válida).

### Por que o `removeLiquidityFromPool` nunca teve esse bug?

Porque `removeLiquidity` não cria conta nova — opera numa posição já existente, então o único signer é o usuário. Não há keypair adicional faltando.

### Arquivos alterados

- `src/hooks/useSolanaSign.ts` — reverter `signLegacyTx` para passar bytes serializados via `tx.serialize({ requireAllSignatures: false, verifySignatures: false })`. Manter validação do feePayer.
- `src/services/solana/meteoraLiquidity.ts > addLiquidityToPool` — gerar `Keypair.generate()` para a posição, passar a `publicKey` do keypair ao SDK, e fazer `tx.partialSign(positionKeypair)` em cada tx que requer essa assinatura ANTES do usuário assinar.

### Sem alterações

- `removeLiquidityFromPool` (não tem o problema).
- `signVersionedTx` (já passa bytes corretamente, swaps Jupiter funcionam).
- Buffers de SOL, dropdown "Pagar com", validações, retry de "Privy ainda inicializando".
- Outras abas, Alfred, lending, staking.

### Critério de sucesso

1. Modal de assinatura abre normalmente sem `o.slice is not a function`.
2. Usuário assina, transação é enviada, confirma sem `Missing signature for 1111...112`.
3. Posição aparece na aba "Minhas Posições" após ~30s.
4. Funciona nos 3 modos de pagamento (SOL, USDC, USDT) e em todos os 7 pares.
5. Resgate (`removeLiquidity`) e demais fluxos seguem inalterados.


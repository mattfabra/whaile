

## Correção: erro "Missing signature for public key 11111111111111111111111111111112" no addLiquidity

### Causa raiz

O erro **NÃO** é falta de assinatura do System Program. O hash `11111111111111111111111111111112` é o endereço base58 do **placeholder vazio** (32 bytes de zeros) que aparece quando uma `Transaction` legacy é serializada SEM as assinaturas do signatário.

Em `src/hooks/useSolanaSign.ts > signLegacyTx` (linha 123) estamos fazendo:

```ts
const serialized = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
const result = await signTransaction({ transaction: serialized, wallet });
return Transaction.from(result.signedTransaction);
```

O problema: o hook `useSignTransaction` do `@privy-io/react-auth/solana` espera o **objeto `Transaction` (ou `VersionedTransaction`) inteiro**, não os bytes serializados. Quando passamos os bytes:

1. Privy interpreta os bytes como uma "transação serializada" mas acaba enviando para o embedded wallet uma estrutura onde o slot do signatário fica vazio (placeholder all-zeros = `11111111111111111111111111111112` em base58).
2. A modal de assinatura abre (por isso essa vez o usuário viu — antes nem chegava aqui), mas o que volta tem a assinatura no lugar errado.
3. `Transaction.from(signedBytes)` reconstrói uma tx onde o pubkey do signatário foi substituído pelo all-zeros, e na hora de chamar `signedTx.serialize()` em `meteoraLiquidity.ts` (linha 455) — que valida assinaturas — explode com "Missing signature for `1111...112`".

Para `VersionedTransaction` (`signVersionedTx`) o mesmo padrão funciona porque `tx.serialize()` de uma versioned tx **inclui o placeholder de signatário corretamente** e Privy aceita esse formato. Para legacy, não.

### Correção

#### 1) `src/hooks/useSolanaSign.ts > signLegacyTx`

Trocar a serialização manual por passagem direta do objeto `Transaction` ao `signTransaction` do Privy. O SDK do Privy detecta o tipo e cuida da serialização internamente, preservando o slot do signatário:

```ts
const result = await signTransaction({
  transaction: tx,            // objeto Transaction direto
  wallet: wallet as any,
});

// Privy retorna ou um Transaction, ou bytes — normalizar
const signed = result.signedTransaction;
if (signed instanceof Transaction) return signed;
const bytes = signed instanceof Uint8Array ? signed : new Uint8Array(signed);
return Transaction.from(bytes);
```

#### 2) Garantia adicional pós-assinatura

Antes do `return`, validar que a transação assinada tem ao menos uma assinatura não-nula no slot do feePayer. Se vier zerada (defesa contra futura regressão do Privy), lançar erro claro:

```ts
const sig = signedTx.signatures.find(s => s.publicKey.equals(tx.feePayer!));
if (!sig?.signature || sig.signature.every(b => b === 0)) {
  throw new Error('A carteira retornou uma assinatura inválida. Tente novamente.');
}
```

#### 3) Mesmo cuidado em `signVersionedTx` (preventivo)

Trocar também o `signVersionedTx` para passar o objeto `VersionedTransaction` direto em vez de `tx.serialize()`. Já funciona hoje, mas pelo mesmo motivo é a forma correta documentada pela Privy e evita o mesmo bug se o SDK mudar comportamento.

### Por que o modal apareceu agora e antes não?

Antes da migração para `useSolanaSign.signLegacyTx` (mensagem anterior), o `addLiquidity` usava o `signTransaction` legado do `UnifiedWalletContext`, que falhava ANTES de abrir o modal com "Privy ainda inicializando". Agora chega ao modal — o que prova que o caminho até a assinatura está correto, só o formato do payload enviado a Privy está errado.

### Arquivos alterados

- `src/hooks/useSolanaSign.ts` — corrigir `signLegacyTx` (passar objeto `Transaction` direto + validar assinatura) e ajustar `signVersionedTx` por simetria.

### Sem alterações

- `meteoraLiquidity.ts`, `meteoraZapIn.ts`, `useMeteoraZapIn.ts` — a interface `signLegacyTx(tx) => Promise<Transaction>` continua igual.
- Swap manual, staking, lending, withdraw, Alfred — usam o mesmo hook e ficam mais robustos pelo caminho.

### Critério de sucesso

1. Depósito USDT/USDC pagando com USDT (ou qualquer combinação) chega no modal de assinatura, usuário aprova, e o `addLiquidity` confirma sem erro de "Missing signature".
2. Console mostra `[SolanaSign] Signing legacy tx with: ...` seguido de `[MeteoraLiquidity] Transaction confirmed: <hash>`.
3. Swaps Jupiter (que usam `signVersionedTx`) continuam funcionando inalterados.
4. Resgate (`removeLiquidityFromPool`), staking e lending — que também passam por `signLegacyTx` — seguem funcionando.


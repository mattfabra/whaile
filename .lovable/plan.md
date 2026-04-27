## Problema

Ao clicar em "Resgatar tudo" na seção **Minha Liquidez** (aba Posições), o sistema dispara o fluxo de assinatura do Meteora antes da carteira Privy estar totalmente hidratada, lançando:

```
Carteira Whaile (Privy) ainda inicializando. Aguarde alguns segundos e tente novamente.
```

A mensagem vem de `src/services/solana/signTransaction.ts` (`throwPrivyNotReady`) quando `wallets[]` da Privy ainda está vazio no momento da chamada.

## Causa

1. O botão "Resgatar tudo" em `src/components/earn/Posicoes.tsx` não verifica prontidão da carteira — só checa `liquidity.isWithdrawing`.
2. O `withdraw` em `src/hooks/useMeteoraLiquidity.ts` valida apenas `address` e `signTransaction` truthy, mas **não aguarda** a hidratação dos `wallets` da Privy. Quando o usuário clica logo após abrir a aba, `signTransaction` existe (é uma função estável vinda do contexto) mas internamente o array `wallets` ainda está vazio, e `signLegacyTransaction` falha.

## Correção (escopo isolado — apenas fluxo de Liquidez/Posições)

### 1. Expor prontidão da carteira no `UnifiedWalletContext`

Em `src/contexts/UnifiedWalletContext.tsx`:
- Derivar `isWalletReady = ready && authenticated && wallets.length > 0 && !!activeAddress`.
- Adicionar `isWalletReady: boolean` à interface `UnifiedWalletContextType` e ao objeto `value` retornado pelo provider.

Isso evita acoplar componentes diretamente ao `usePrivy()` e respeita a arquitetura existente de wrapper único.

### 2. Gate no botão "Resgatar tudo" da liquidez

Em `src/components/earn/Posicoes.tsx`, na seção **Minha Liquidez**:
- Consumir `isWalletReady` de `useUnifiedWallet()`.
- Trocar `disabled={liquidity.isWithdrawing}` por `disabled={!isWalletReady || liquidity.isWithdrawing}`.
- Texto dinâmico do botão: `'Aguardando carteira...'` quando `!isWalletReady`, `'Resgatando...'` durante withdraw, `'Resgatar tudo'` caso contrário.
- Aplicar a mesma lógica ao botão **"Confirmar resgate"** do `LiquidityWithdrawDialog` (passar `isWalletReady` por prop e desabilitar quando false).

Não alterar botões de Staking, Farming nem RWA — escopo restrito ao bug reportado.

### 3. Retry de espera no hook (defesa em profundidade)

Em `src/hooks/useMeteoraLiquidity.ts`, dentro de `withdraw` (e por simetria, `deposit`):

```typescript
const withdraw = useCallback(async (poolKey) => {
  // Aguarda até 10s pela hidratação da carteira (cobre casos onde
  // o usuário clicou antes do gate da UI atualizar).
  const start = Date.now();
  while ((!address || !signTransaction) && Date.now() - start < 10000) {
    await new Promise(r => setTimeout(r, 300));
  }
  if (!address || !signTransaction) {
    toast.error('Carteira não está pronta. Aguarde e tente novamente.');
    return false;
  }
  // ... fluxo existente inalterado
}, [address, signTransaction, loadUserDeposits]);
```

Como `address` e `signTransaction` vêm de refs reativas no contexto, o loop captura a hidratação assim que ela ocorre. Não substitui o gate da UI — é fallback.

## Arquivos afetados

- `src/contexts/UnifiedWalletContext.tsx` — expor `isWalletReady`.
- `src/components/earn/Posicoes.tsx` — gate no botão de resgate de liquidez.
- `src/components/earn/LiquidityWithdrawDialog.tsx` — receber e respeitar `isWalletReady` no botão "Confirmar resgate".
- `src/hooks/useMeteoraLiquidity.ts` — wait-loop em `withdraw` (e `deposit`).

## Comportamento esperado

- Botão "Resgatar tudo" fica desabilitado e mostra "Aguardando carteira..." até a Privy hidratar.
- Mesmo se o usuário conseguir disparar antes do gate atualizar, o hook aguarda até 10s.
- Erro "ainda inicializando" deixa de aparecer; em caso de falha real, mensagem amigável "Carteira não está pronta. Aguarde e tente novamente."
- Nenhuma alteração nas demais seções (Staking, Farming, RWA), na lógica de discovery do Meteora, ou no SDK.

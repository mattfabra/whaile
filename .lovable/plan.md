# Auditoria Completa: Problemas Críticos e Plano de Correção

## PROBLEMA CRÍTICO #1 — `useOnchainAssets` usa EVM (ethers.js) em vez de Solana

O hook `useOnchainAssets.ts` — que é declarado como "ÚNICA FONTE DE VERDADE" para saldos — ainda usa **ethers.js** (EVM/Ethereum) para buscar saldos:

- `ethers.formatEther(nativeBalance)` 
- `ethers.Contract(token.address, ERC20_ABI, provider)` 
- `signer?.provider` (EVM provider)
- `getBalance()` via ethers provider

**Mas a plataforma é 100% Solana.** O `UnifiedWalletContext` já busca saldos SOL e SPL tokens corretamente via `@solana/web3.js` (linhas 118-143). Portanto, `useOnchainAssets` **nunca funciona** com a wallet Privy/Solana porque `signer` é sempre `null` (linha 196 do UnifiedWalletContext: `signer: null`).

**Resultado**: Portfolio Value, Personal Portfolio e Asset Distribution ficam vazios ou usam dados locais/mock quando conectado.

## PROBLEMA CRÍTICO #2 — `AssetDistribution` não usa dados on-chain

O componente `AssetDistribution.tsx` usa `const { assets } = useWallet()` (dados locais/mock do WalletContext), **ignorando completamente** os assets on-chain da Solana. Enquanto `PortfolioSummary` e `PersonalPortfolio` já foram corrigidos para usar `useOnchainAssets`, o `AssetDistribution` ficou para trás.

## PROBLEMA #3 — Saldos SPL tokens com decimais hardcoded

No `UnifiedWalletContext` (linha 136), todos os tokens SPL têm decimais hardcoded como `1e9`, mas USDC/USDT usam 6 decimais, JUP usa 6 decimais. Isso mostra saldos errados (1000x maiores) para stablecoins.

## PROBLEMA #4 — `useOnchainAssets` precisa usar dados do `UnifiedWalletContext`

Em vez de refazer toda a lógica de fetching com ethers.js, o `useOnchainAssets` deve consumir os dados que o `UnifiedWalletContext` já busca corretamente (`solBalance`, `tokens`).

---

## Plano de Correção

### Passo 1 — Reescrever `useOnchainAssets` para Solana

Remover toda dependência de ethers.js. O hook deve:

1. Ler `solBalance` e `tokens` do `UnifiedWalletContext` (já buscados via RPC Solana)
2. Mapear mint addresses para symbols usando `SOLANA_KNOWN_TOKENS`
3. Buscar preços via `useCryptoPrices` (Jupiter API)
4. Retornar `OnchainAsset[]` formatados

Isso elimina duplicação de lógica e garante que o hook funcione com a wallet Privy.

### Passo 2 — Corrigir decimais SPL no `UnifiedWalletContext`

Na função `fetchBalances`, usar os decimais corretos de cada token ao parsear o saldo:

- Ler o campo `decimals` do token account data (ou mapear via `SOLANA_KNOWN_TOKENS`)
- USDC/USDT = 6 decimais, SOL/mSOL = 9 decimais, JUP = 6 decimais

### Passo 3 — Corrigir `AssetDistribution` para usar dados on-chain

Mesma pattern de `PersonalPortfolio`:

- Importar `useUnifiedWallet` e `useOnchainAssets`
- Quando `isConnected`, usar `onchainAssets` em vez de `localAssets`

### Passo 4 — Validar integração do Alfred com wallet

O `useAlfredOperationExecutor` já usa `address` do `UnifiedWalletContext` e `wallets` do Privy. Está correto. Validar que `signVersionedTransaction` e `createLegacyTransactionSigner` funcionam com a wallet Privy conectada.

---

## Arquivos a alterar

1. `**src/hooks/useOnchainAssets.ts**` — reescrever para consumir dados do UnifiedWalletContext (Solana RPC)
2. `**src/contexts/UnifiedWalletContext.tsx**` — corrigir parsing de decimais SPL tokens
3. `**src/components/portfolio/AssetDistribution.tsx**` — usar dados on-chain quando conectado

## Resultado esperado  
  
Whaile Wallet Privy Funcionando

- Portfolio Value mostra saldo real da wallet Solana (SOL + SPL tokens)
- Personal Portfolio lista todos os tokens com saldos corretos
- Asset Distribution mostra distribuição real dos assets on-chain
- Alfred executa operações usando o saldo real da wallet
- Tudo sincronizado com a mesma fonte de dados (Solana RPC via UnifiedWalletContext)


## PR 6 — Integração Privy como Infraestrutura da WhAiLe Wallet

### Contexto

Substituir a wallet local (ethers.Wallet + AES localStorage) pela infraestrutura Privy (MPC embedded wallet). Para o usuário, continua sendo "WhAiLe Wallet". Privy fica invisível.

---

### Arquitetura Atual vs. Nova

```text
ANTES:
  LocalWalletContext (ethers.Wallet local, AES, seed phrase)
  WalletConnectionContext (MetaMask window.ethereum)
  UnifiedWalletContext (unifica ambas)

DEPOIS:
  PrivyProvider (infraestrutura invisível)
  PrivyWalletContext (substitui LocalWalletContext, mesma interface)
  WalletConnectionContext (MetaMask — mantido ou migrado para Privy)
  UnifiedWalletContext (unifica ambas, sem mudança de interface)
```

---

### Tarefas

**1. Instalar `@privy-io/react-auth` e configurar App ID**
- Adicionar pacote npm
- `VITE_PRIVY_APP_ID=cmm7zruuz008g0clam5tkbnie` no `.env`
- A chave é pública (publishable), seguro no frontend

**2. Adicionar `PrivyProvider` no `AppProviders.tsx`**
- Envolver toda a app com `PrivyProvider` (antes do NetworkProvider)
- Config: `embeddedWallets: { createOnLogin: 'all-users' }`, login methods: `['email', 'google']`
- Appearance: branding customizado WhAiLe (sem menção a Privy)

**3. Criar `PrivyWalletContext` (substitui `LocalWalletContext`)**
- Expõe a **mesma interface** (`address`, `signer`, `isLocked`, `hasWallet`, `isLoading`, etc.)
- Internamente usa `usePrivy()` e `useWallets()` do SDK Privy
- `createWallet` → `login()` do Privy (email/Google) → embedded wallet criada automaticamente
- `lockWallet` → `logout()` do Privy
- `unlockWallet` → `login()` novamente
- `signer` → obtido via `wallet.getEthersProvider().getSigner()`
- Sem seed phrase, sem password local, sem AES — tudo via MPC do Privy

**4. Atualizar `UnifiedWalletContext`**
- Trocar `useLocalWallet()` por `usePrivyWallet()` (novo hook)
- Lógica de prioridade mantida: MetaMask conectada → external, senão → embedded Privy
- Interface pública inalterada — todos os consumidores continuam funcionando

**5. Atualizar componentes de UI**
- **WalletOnboarding**: Simplificar — em vez de senha + seed phrase, mostrar login via email/Google com branding WhAiLe
- **WalletUnlock**: Simplificar — chamar `login()` do Privy
- **WalletButton, WalletSelector, LocalWalletButton**: Trocar `useLocalWallet` → `usePrivyWallet`
- **ExportImport, WalletRecovery**: Desabilitar/remover (Privy gerencia chaves via MPC)
- **Auth.tsx**: Integrar com Privy login para criar wallet automaticamente no signup

**6. Atualizar `AuthContext`**
- Trocar referência a `useLocalWallet` para `usePrivyWallet`
- Login Supabase pode ser vinculado ao login Privy (mesmo email)

**7. Manter compatibilidade com contratos**
- O signer do Privy (`ethersProvider.getSigner()`) é compatível com ethers.js v6
- Todos os hooks on-chain (`useOnchainAssets`, `useUnifiedBalance`, `TransactionContext`) continuam inalterados — consomem `UnifiedWalletContext` que mantém a mesma interface

**8. Deprecar módulos locais (não deletar ainda)**
- Marcar como deprecated: `LocalWalletContext`, `localWalletService.ts`, `secureStorage.ts`, `securityService.ts`
- Manter arquivos para rollback caso necessário

---

### Detalhes Técnicos

**PrivyProvider config:**
```typescript
{
  appId: import.meta.env.VITE_PRIVY_APP_ID,
  config: {
    embeddedWallets: {
      createOnLogin: 'all-users',
      noPromptOnSignature: true,
    },
    loginMethods: ['email', 'google'],
    appearance: {
      theme: 'dark',
      logo: '/whaile-logo.png', // branding WhAiLe
      showWalletLoginFirst: false,
    },
  }
}
```

**Impacto nos consumidores:**
- 15 arquivos importam `useLocalWallet` — todos migram para `usePrivyWallet` (mesma interface)
- `useUnifiedWallet`, `useOnchainAssets`, `useUnifiedBalance` — sem mudança
- Smart contracts, TransactionContext — sem mudança (signer compatível)

---

### Riscos e Mitigações

| Risco | Mitigação |
|---|---|
| Privy SDK pesado | Lazy load do PrivyProvider |
| Incompatibilidade signer | Privy retorna ethers.providers.Web3Provider compatível |
| Rollback necessário | LocalWalletContext mantido como deprecated |
| Branding Privy aparecendo | Config `appearance` + CSS overrides |


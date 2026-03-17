

## Plano: Substituir Marinade por SolBlaze + Tracking de Rendimento

### CORREÇÃO 1 — Substituir Marinade por SolBlaze

**Arquivo: `src/services/solana/marinadeStaking.ts`**
- Renomear para `src/services/solana/solblazeStaking.ts` (ou reescrever no mesmo arquivo)
- Trocar os endereços:
  - Stake Pool: `stk9ApL5HeVAwPLr3TLhDXdZS8ptVu7zp6ov84HpwHA` (SolBlaze)
  - Mint bSOL: `bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1`
- Exportar como `classicStaking` (em vez de `marinadeStaking`)
- Mesma estrutura do `jitoStaking.ts` — totalmente compatível com `@solana/spl-stake-pool`

**Arquivo: `src/hooks/useSolanaStaking.ts`**
- Trocar import de `marinadeStaking` para `classicStaking` (do novo arquivo)

### CORREÇÃO 2 — Tracking de Rendimento Acumulado

**Arquivo: `src/hooks/useSolanaStaking.ts`**
- Após depósito bem-sucedido, salvar em `localStorage` (chave por wallet + tipo):
  - `totalDeposited`: soma acumulada de SOL depositados
  - Formato: `staking_deposits_{walletAddress}_{type}` → `{ totalDeposited: number }`
- Ao carregar balances, calcular rendimento:
  - `earnings = solEquivalent - totalDeposited` (se `totalDeposited` existe)
  - Se não existir dados salvos e o saldo for > 0, exibir "Calculando..."
- Expor `classicEarnings` e `premiumEarnings` (number | null) no retorno do hook

**Arquivo: `src/components/earn/EarnStaking.tsx`**
- Nos cards de cada opção, adicionar exibição do rendimento acumulado:
  - Se `earnings === null` e saldo > 0: "Calculando..."
  - Se `earnings > 0`: "+X.XXXX SOL" em verde
  - Se `earnings <= 0`: não exibir ou mostrar "0.0000 SOL"

### Arquivos alterados (somente estes)
1. `src/services/solana/marinadeStaking.ts` → reescrito como SolBlaze
2. `src/hooks/useSolanaStaking.ts` → import atualizado + localStorage tracking + earnings
3. `src/components/earn/EarnStaking.tsx` → exibir rendimento acumulado nos cards


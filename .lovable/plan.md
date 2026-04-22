

## Bug fix: Alfred não reconhece bSOL/jitoSOL como posições de staking + preço $0.00

### Causa raiz

**Bug 1 — staking não detectado**
Em `supabase/functions/alfred-chat/index.ts:815-820`, "POSIÇÕES ATIVAS" lê **apenas** `assets.positions.staking[]`, que vem de `useEarnPositions` (Supabase + RPC consolidados). Quando o snapshot dessa fonte chega vazio (race condition, ou usuário com bSOL recebido fora do fluxo Whaile), o bloco mostra "(nenhuma)" mesmo com bSOL/jitoSOL > 0 listado em ATIVOS DO USUÁRIO. O LLM, instruído a usar POSIÇÕES ATIVAS como fonte de verdade (linha 328), conclui "sem staking".

Pior: o prompt nunca diz **"bSOL na carteira = Staking Clássico ativo"**. Para o LLM, bSOL é só um SPL token comum.

**Bug 2 — preço bSOL $0.00**
No `MINT_TO_META` (linhas 689-690), `jitoSOL` e `bSOL` **não têm `cgId`**. Resultado:
- Jupiter Price API v3 frequentemente não retorna LSTs (liquidez baixa no agregador) → `priceMap[bSO...]` fica vazio.
- Fallback CoinGecko não dispara (sem `cgId` definido).
- Sem variação 24h.
- Linha exibida: `bSOL: 0.008531 bSOL = $0.0000`.

A memória `mem://technical/solana/lst-pricing-strategy` registra que LSTs devem ser precificados via swap-quote proxy de 1 SOL no Jupiter (pois APIs diretas falham), mas isso **não está implementado** dentro de `buildUserAssetsContext`.

---

### Correção

**1. `supabase/functions/alfred-chat/index.ts` — preço de LSTs**

Adicionar `cgId` no mapa para fallback imediato:
- `J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn`: `cgId: "jito-staked-sol"`
- `bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1`: `cgId: "blazestake-staked-sol"`

Isso resolve preço + variação 24h via CoinGecko (fonte secundária já existente). Como reforço — caso CG também falhe — adicionar uma **derivação via SOL**: `priceMap[bSOL] = priceMap[SOL] * exchangeRate`. Para o exchange rate, usar uma constante razoável (`bSOL ≈ 1.06 SOL`, `jitoSOL ≈ 1.10 SOL`) com aviso no log: é aproximação, melhor que $0.00. (Implementação completa do swap-quote proxy fica fora do escopo deste fix.)

**2. `supabase/functions/alfred-chat/index.ts` — sintetizar staking ativo a partir de bSOL/jitoSOL na carteira**

Em `buildUserAssetsContext`, após o loop de SPL tokens e antes de montar `posLines`, **derivar posições de staking do saldo on-chain** se o array `positions.staking` não as cobrir:

```ts
const bSolToken = (assets.tokens || []).find(t => t.mint === "bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1");
const jitoSolToken = (assets.tokens || []).find(t => t.mint === "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn");
const hasClassicInPositions = (p.staking || []).some(s => s.type === "classic");
const hasPremiumInPositions = (p.staking || []).some(s => s.type === "premium");

if (bSolToken && bSolToken.amount > 0 && !hasClassicInPositions) {
  const solEq = bSolToken.amount * 1.06; // exchange rate aproximado
  posLines.push(`- Staking Clássico SolBlaze: ${bSolToken.amount.toFixed(6)} bSOL (~${solEq.toFixed(6)} SOL equiv.) [derivado do saldo on-chain]`);
}
if (jitoSolToken && jitoSolToken.amount > 0 && !hasPremiumInPositions) {
  const solEq = jitoSolToken.amount * 1.10;
  posLines.push(`- Staking Premium Jito: ${jitoSolToken.amount.toFixed(6)} jitoSOL (~${solEq.toFixed(6)} SOL equiv.) [derivado do saldo on-chain]`);
}
```

Assim, ter bSOL/jitoSOL na carteira **garante** que POSIÇÕES ATIVAS mostre a posição, mesmo se a fonte agregada falhar.

**3. `supabase/functions/alfred-chat/index.ts` — prompt: mapeamento explícito LST ↔ produto Whaile**

Adicionar bloco antes de `STAKING:` (linha 158) e dentro das regras de unstaking (perto de linha 328):

```
MAPEAMENTO TOKEN ↔ PRODUTO WHAILE (REGRA CRÍTICA):
- Saldo de bSOL > 0 na carteira = posição ATIVA de Rendimento Clássico (SolBlaze).
- Saldo de jitoSOL > 0 na carteira = posição ATIVA de Rendimento Premium (Jito).
- "Resgatar staking clássico" = vender/swap bSOL → SOL.
- "Resgatar staking premium" = vender/swap jitoSOL → SOL.
- NUNCA diga "você não tem staking ativo" se houver bSOL ou jitoSOL listado em ATIVOS DO USUÁRIO. Trate o saldo do LST como prova de posição ativa.
```

Atualizar a regra "FONTE DE VERDADE" (linha 328) para incluir: *"Se POSIÇÕES ATIVAS estiver vazia mas houver bSOL/jitoSOL em ATIVOS DO USUÁRIO, considere essa posição ativa do tipo correspondente."*

---

### Resultado esperado

| Cenário | Antes | Depois |
|---|---|---|
| Usuário com 0.0085 bSOL pergunta "tenho staking?" | "Você não tem staking ativo" | "Você tem Rendimento Clássico (0.0085 bSOL ≈ 0.0091 SOL). Quer resgatar?" |
| Listagem de ativos | `bSOL: 0.0085 ($0.0000)` | `bSOL: 0.0085 ($1.72) — +0.5% hoje` (via CG) |
| "resgatar meu staking clássico" | "sem posição" → trava | Confirma posição → emite JSON de swap bSOL → SOL |
| jitoSOL > 0 | mesmo bug | Reconhecido como Rendimento Premium |

### Arquivos alterados

1. `supabase/functions/alfred-chat/index.ts` — adicionar `cgId` para bSOL/jitoSOL em `MINT_TO_META`; fallback de preço via SOL × exchange rate; sintetizar entradas em POSIÇÕES ATIVAS quando há LST na carteira; atualizar prompt com mapeamento explícito LST ↔ produto.

Sem mudança em frontend, banco, ou outros componentes. Sem mudança de UX para usuários sem LST.


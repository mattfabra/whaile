

## Correção do erro "insufficient funds" no depósito de liquidez (Zap-in com SOL)

### Causa raiz confirmada

Quando o usuário faz Zap-in **pagando com SOL** num par que contém SOL (ex: SOL/USDT):
1. Sistema faz swap de metade do SOL → USDT (ok, settled).
2. Para a perna do SOL, usa `sourceAmount / 2 * 0.99` como `finalA` — valor **bruto** digitado.
3. Meteora cria 2 ATAs novos (~0.004 SOL cada de rent) + tenta envolver `finalA` em WSOL.
4. **Não sobra SOL suficiente** porque o cálculo não desconta: rent dos ATAs, fees Jupiter pagas no swap, fee de rede da própria tx Meteora, nem o buffer reservado.
5. `TransferChecked` (WSOL → pool) falha com `insufficient funds`.

O polling de SPL funciona, mas SOL nativo nunca é polled — então o `finalA` fica otimista demais.

### Solução: ler saldo REAL de SOL pós-swaps e aplicar margens conservadoras

**Arquivo: `src/services/solana/meteoraZapIn.ts`**

1. **Ler saldo nativo de SOL** após os swaps (via `connection.getBalance`), igual já fazemos com SPL.
2. **Calcular `finalSOL` a partir do delta real**: `(saldoSolAtual - saldoSolBaseline) * 0.95` quando o swap foi para SOL, ou `(saldoSolAtual - LIQUIDITY_SOL_BUFFER - extraRent)` quando o source é SOL e ele entra direto no pool.
3. **Reservar SOL adicional para rent de ATAs**: a tx Meteora cria 2 ATAs (~0.008 SOL) + rent da posição (~0.057 SOL) + fees (~0.005 SOL). Já temos `LIQUIDITY_SOL_BUFFER = 0.07` mas precisamos garantir que esse buffer **fique no saldo após o depósito**.
4. **Para a perna SOL do pool**: `finalSOL = max(0, saldoAtualSol - LIQUIDITY_SOL_BUFFER) * 0.97` (margem extra de 3% para flutuação de fees).
5. **Logar antes do `addLiquidityToPool`**: saldos lidos, `finalA`/`finalB`, e validar que `finalSOL > 0` (se não, retornar erro amigável: "Após as conversões, não sobrou SOL suficiente para o depósito. Tente um valor menor.").

**Arquivo: `src/services/solana/meteoraLiquidity.ts`** (apenas se preciso ajuste)

6. Validação de SOL no `addLiquidityToPool`: já desconta `LIQUIDITY_SOL_BUFFER`, mas com source=SOL o valor passado já vem reduzido — vai funcionar.

### Resultado esperado

| Cenário | Antes | Depois |
|---|---|---|
| Source SOL, pool SOL/USDT, R$50 | "insufficient funds" no TransferChecked | Lê saldo SOL real após swap, deposita 97% do disponível menos buffer |
| Source USDC, pool SOL/USDT | Já funciona (SOL vem do swap, polled como SPL via WSOL na ATA temporária) | Igual, agora com fallback explícito caso WSOL não seja detectado |
| Sobra SOL exatamente no limite | Falha silenciosa | Erro amigável: "Não sobrou SOL suficiente, reduza o valor" |

### Arquivos alterados

- `src/services/solana/meteoraZapIn.ts` (~30 linhas adicionadas/modificadas em `executeZapIn`):
  - Snapshot do saldo SOL nativo no início.
  - Após swaps, releitura do saldo SOL via `connection.getBalance`.
  - Cálculo de `finalA`/`finalB` para SOL baseado em delta real menos buffer.
  - Guard clause: se `finalSOL <= 0`, retornar erro amigável antes de chamar Meteora.

### Sem alterações

- DB, backend, hook `useMeteoraZapIn`, dialog UI, withdraw, outras telas, Alfred.


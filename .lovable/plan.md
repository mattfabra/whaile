
## Correção do fluxo de Liquidez: erro falso de USDT + falha real na perna SOL

### Problema real identificado

O app provavelmente **não está errando o saldo de USDT em si**. O que está acontecendo é:

1. O Zap-in faz as conversões corretamente.
2. Na etapa `addLiquidity`, o SDK da Meteora cria contas, faz `SyncNative` para WSOL e tenta executar `AddLiquidityByStrategy2`.
3. O `TransferChecked` falha por **saldo insuficiente na perna que será transferida naquele momento**.
4. O parser atual em `meteoraLiquidity.ts` **chuta que, em pares com SOL, o token que falhou foi o token não-SOL**:
   - em `SOL/USDT`, ele transforma qualquer `TransferChecked insufficient funds` em “USDT insuficiente”.
5. Pelos logs que você enviou, como aparece `SyncNative` imediatamente antes do `TransferChecked`, o caso mais provável é:
   - **a falha real é na perna SOL/WSOL**, não no USDT.

Ou seja: o toast está **enganando o diagnóstico**. O problema parece ser principalmente de **sizing/validação da perna SOL**, não de leitura errada do USDT.

### O que os erros do console querem dizer

#### 1) `Program log: Instruction: SyncNative`
A Meteora está convertendo SOL nativo em **WSOL temporário** para conseguir usar a perna SOL dentro da liquidez.

#### 2) `Program log: Instruction: TransferChecked`
É a transferência real do token para o pool.

#### 3) `Program log: Error: insufficient funds`
Na hora dessa transferência, **o token/account usado naquela instrução não tinha saldo suficiente**.

#### 4) `Error::getEstimatedComputeUnitUsageWithBuffer`
Isso é efeito colateral da simulação da transação falhando. Não é o problema principal. A simulação quebra porque a instrução interna de token falhou.

#### 5) `api.mainnet-beta.solana.com 403` / `pi.mainnet-beta.solana.com 403`
Isso indica que parte do app ou alguma lib ainda está tentando usar o **RPC público da Solana** em vez do RPC configurado do projeto.  
Não é a causa direta do `insufficient funds`, mas pode deixar leitura de saldo/simulação inconsistente e precisa ser corrigido.

---

## O que implementar

### 1) Corrigir o diagnóstico do erro on-chain
**Arquivo:** `src/services/solana/meteoraLiquidity.ts`

Trocar a lógica de `parseProgramErrorLogs` para parar de assumir que:
- “se o par tem SOL, então o erro foi no token não-SOL”.

Nova regra:
- Se houver `SyncNative` antes do `TransferChecked`, tratar como **provável falha na perna SOL/WSOL**.
- Se não der para identificar com segurança, mostrar erro **genérico e honesto**, por exemplo:
  - `Saldo insuficiente para uma das pernas do depósito (SOL/WSOL ou token do par).`
- Só mostrar “USDT insuficiente” ou “USDC insuficiente” quando houver evidência clara.

Resultado:
- some o toast enganoso de “USDT insuficiente” quando o erro real é SOL.

### 2) Medir o saldo final real das duas pernas imediatamente antes do depósito
**Arquivo:** `src/services/solana/meteoraZapIn.ts`

Hoje o código já mede parte disso, mas ainda calcula a perna SOL de forma global demais.

Ajuste:
- Recalcular as duas pernas **logo antes** de chamar `addLiquidityToPool`.
- Para SPL:
  - usar o saldo on-chain atual menos baseline;
  - aplicar margem conservadora.
- Para SOL:
  - usar `connection.getBalance` no instante final;
  - descontar:
    - `LIQUIDITY_SOL_BUFFER`
    - reserva extra de criação de contas/rent
    - margem de segurança adicional
- Nunca mandar para Meteora um valor SOL “otimista”.

Objetivo:
- o valor enviado para `initializePositionAndAddLiquidityByStrategy` precisa ser **menor que o saldo realmente usável após wrap + rent + fees**.

### 3) Aplicar um cap final pelo saldo real disponível de cada lado
**Arquivos:**  
- `src/services/solana/meteoraZapIn.ts`
- `src/services/solana/meteoraLiquidity.ts`

Antes do `addLiquidityToPool`, calcular algo como:

- `finalA = min(valorPlanejadoA, saldoRealDisponivelAComMargem)`
- `finalB = min(valorPlanejadoB, saldoRealDisponivelBComMargem)`

Isso evita o caso:
- swap entregou um pouco menos,
- houve arredondamento,
- houve rent/fee extra,
- e o app tenta depositar mais do que sobrou.

### 4) Remover fallback para RPC público e unificar conexão
**Arquivos prováveis:**
- `src/services/solana/meteoraZapIn.ts`
- `src/services/solana/meteoraLiquidity.ts`
- `src/services/solana/jupiterService.ts`
- `src/components/app/PrivyWrapper.tsx`

Hoje há vários pontos usando:
- `import.meta.env.VITE_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'`

Trocar isso por uma fonte única de RPC, sem fallback silencioso para o público.

Implementação sugerida:
- criar util compartilhado de RPC, por exemplo `src/services/solana/rpc.ts`
- exportar:
  - `getSolanaRpcUrl()`
  - `getSolanaConnection()`

Se a env não existir:
- logar claramente
- falhar de forma explícita em vez de cair no RPC público.

Resultado:
- elimina os `403` do console
- reduz inconsistência entre quote, saldo, simulação e envio.

### 5) Melhorar logs de diagnóstico antes da Meteora
**Arquivos:**
- `src/services/solana/meteoraZapIn.ts`
- `src/services/solana/meteoraLiquidity.ts`

Adicionar logs estruturados imediatamente antes do depósito:
- saldo SOL atual
- saldo SPL atual de A/B
- baseline A/B
- delta A/B
- `finalA`
- `finalB`
- `requiredSol`
- par e source token

Isso vai permitir confirmar no próximo teste:
- se a falha ainda é SOL
- ou se existe algum caso real de leitura errada do USDT

### 6) Melhorar a mensagem final para o usuário
**Arquivos:**
- `src/services/solana/meteoraLiquidity.ts`
- `src/hooks/useMeteoraZapIn.ts` se precisar ajustar o toast final

Mensagens esperadas:
- Se a perna SOL ficar curta:
  - `Após as conversões, não sobrou SOL suficiente para criar a posição e adicionar liquidez. Reduza o valor ou mantenha mais SOL livre na carteira.`
- Se a perna SPL realmente ficar curta:
  - `A conversão entregou menos {token} do que o necessário para o depósito. Reduza o valor e tente novamente.`
- Se não der para identificar o lado:
  - `Conversões concluídas, mas a liquidez não pôde ser criada com o saldo disponível nas pernas do par. Os tokens continuam na sua carteira.`

---

## Arquivos a alterar

### `src/services/solana/meteoraLiquidity.ts`
- corrigir `parseProgramErrorLogs`
- parar de mapear automaticamente erro de par com SOL para USDT/USDC/BTC/ETH
- melhorar preflight final e mensagens
- usar RPC compartilhado

### `src/services/solana/meteoraZapIn.ts`
- recalcular saldos finais reais antes do depósito
- cap final por saldo disponível
- reduzir ainda mais otimismo na perna SOL
- logs detalhados
- usar RPC compartilhado

### `src/services/solana/jupiterService.ts`
- parar fallback silencioso para `api.mainnet-beta.solana.com`
- usar RPC compartilhado

### `src/components/app/PrivyWrapper.tsx`
- garantir que Privy use o mesmo RPC configurado
- evitar fallback para endpoint público

### Novo util sugerido
- `src/services/solana/rpc.ts`

---

## Resultado esperado

### Antes
- swap converte
- add liquidity falha
- toast acusa “USDT insuficiente”
- console mostra `SyncNative` + `TransferChecked insufficient funds`
- aparecem `403` do RPC público

### Depois
- o app identifica corretamente se a falha é SOL/WSOL ou token SPL
- o valor enviado para Meteora respeita o saldo real final pós-swap
- o toast deixa de culpar USDT sem evidência
- os `403` do RPC público somem
- o usuário consegue adicionar liquidez com sizing conservador, ou recebe erro realmente correto

## Sem mudanças
- withdraw
- posições antigas
- banco
- outras abas do Earn
- Alfred

## Critério de sucesso
Testar principalmente:
1. `SOL/USDT` pagando com SOL
2. `SOL/USDT` pagando com USDC
3. `SOL/USDC` pagando com SOL
4. `USDT/USDC` pagando com USDT

O fluxo só será considerado corrigido quando:
- o depósito completar, ou
- o erro exibido bater com a perna realmente insuficiente.

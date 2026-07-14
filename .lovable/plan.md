## Plano

Vou corrigir o fluxo de Adicionar liquidez para que ele seja confiável em qualquer par disponível.

### 1. Fazer o valor em reais ser a fonte da verdade
- Quando o usuário disser “R$10”, “10 reais”, “5 reais de SOL”, etc., o app vai preservar esse valor exato em `amountBRL`.
- Mesmo se o Alfred voltar com `amountToken` calculado, o cliente vai normalizar a confirmação antes de abrir o modal e vai preferir o BRL digitado pelo usuário.
- Resultado esperado: se você pediu R$ 5, o campo abre com `5`; se pediu R$ 10, abre com `10`, sem virar R$4,62 / R$9,77.

### 2. Blindar parsing de valores BRL
- Ajustar o parser para aceitar corretamente:
  - `5`
  - `5,00`
  - `5.00`
  - `R$ 5,00`
  - `1.000,50`
- Evitar bug de transformar `5.00` em `500`.

### 3. Ajustar o prompt do Alfred para liquidez
- Remover/neutralizar as instruções genéricas que mandam o Alfred converter BRL para token ou dividir 50/50 no chat para liquidez.
- Reforçar que liquidez via zap-in deve ir direto para JSON quando já tiver par + moeda de pagamento + valor.
- Corrigir o modelo JSON para `amountBRL: "10"`, sem `R$` e sem cálculo de `amountToken` quando o usuário informou reais.
- Evitar que o Alfred bloqueie conversacionalmente uma operação que o modal consegue validar melhor com preço live.

### 4. Corrigir validação de reserva de SOL
- Usar a reserva efetiva de `0.10 SOL` de forma consistente no seletor/validador de fonte.
- Para pagamento com SOL: permitir quando `saldoSOL >= valorEmSOL + 0.10`.
- Para pagamento com USDC/USDT: permitir quando há saldo da stable e `saldoSOL >= 0.10` para taxas/rent.
- No seu exemplo: saldo `0.134926 SOL`, pagando R$10 em SOL (~0.025 SOL), sobra ~0.109 SOL, então deve ser permitido.

### 5. Fazer o botão “Confirmar depósito” ficar funcional quando a operação é válida
- O botão continuará bloqueado apenas enquanto a cotação/preview ainda está carregando ou quando houver erro real de saldo/cotação.
- Como o valor exato deixa de cair para R$4,62, o bloqueio de valor mínimo (`< R$5`) não vai mais impedir uma operação válida de R$5.
- Se a cotação Jupiter falhar, mostrar uma mensagem clara/retry em vez de parecer que o botão simplesmente não funciona.

### 6. Verificação
- Validar os cenários:
  - USDT/USDC pagando com R$10 de SOL.
  - USDT/USDC pagando com R$5 de SOL.
  - Bitcoin/SOL pagando com R$10 de SOL.
  - Par inexistente, como BTC/ETH, mostrando lista de pares disponíveis.
  - Saldo abaixo da reserva, bloqueando com mensagem clara.

## Arquivos previstos
- `src/hooks/useAlfredChat.ts`
- `src/components/alfred/AlfredLiquidityDialog.tsx`
- `src/components/earn/LiquidityZapInDialog.tsx`
- `src/services/solana/meteoraZapIn.ts`
- `supabase/functions/alfred-chat/index.ts`

Não pretendo mexer em banco de dados nem no fluxo de swap fora do zap-in de liquidez.
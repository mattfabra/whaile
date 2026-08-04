# Plano de Verificação das Operações da Whaile

Objetivo: você conseguir testar, com método, todas as operações do app e ter confiança de que estão corretas — sem depender de "achismo".

## Como isso funciona na prática

Três camadas, do mais barato para o mais caro:

1. **Testes automáticos** — o computador verifica sozinho as contas (taxas, buffers, conversões, formatação de valores). Roda em segundos, pega erro de matemática.
2. **Página de diagnóstico** — uma tela interna `/diagnostico` que checa em tempo real se todos os serviços externos respondem (Helius, Jupiter, Meteora, Kamino, Ondo, cotação USD/BRL, funções do Supabase, Alfred) e mostra verde/vermelho.
3. **Checklist manual guiado** — um roteiro fixo, com valores mínimos reais, que você percorre antes de cada release. É a única camada que prova que a assinatura on-chain funciona de ponta a ponta.

## Etapa 1 — Página `/diagnostico`

Tela protegida (só carrega para a sua carteira). Blocos:

- **Infraestrutura**: RPC Helius, cotação USD/BRL, preço SOL, lista de tokens Jupiter.
- **Edge functions**: ping em `jupiter-proxy`, `kamino-ktx`, `apy-rates`, `alfred-chat`, `alfred-tts`, `alfred-stt`, `solana-rpc-proxy`.
- **Cotações de operação (dry-run, sem assinar)**: cotação de swap SOL→USDC, cotação de staking bSOL/jitoSOL, cotação de Zap-In num par Meteora, cotação Ondo USDY, cotação PAXG, cotação de uma xStock.
- **Consistência de dados**: compara, lado a lado, o que os cards de Posições mostram e o que o Alfred recebe (investido, valor hoje, rendimento, dias). Qualquer divergência acende vermelho — foi exatamente esse o bug de hoje.
- **Saúde do banco**: posições fantasma (registro no banco sem saldo on-chain) e saldo on-chain sem registro.

Cada linha mostra status, tempo de resposta e o erro cru quando falha. Botão "rodar tudo" no topo.

## Etapa 2 — Testes automáticos das contas

Testes que travam as regras de negócio já decididas:

- Buffer de 0,01 SOL nunca é gasto em operação "máximo".
- Zap-In: valor em BRL pedido = valor usado (o bug dos R$ 10 virando R$ 5).
- Bloqueio de liquidez abaixo de R$ 80.
- Taxas Whaile em 0.
- Rendimento = valor de mercado − investido, com sinal (pode ser negativo).
- Formatação BRL/USD e dias ativos.
- Rejeição de par não suportado no Meteora.

## Etapa 3 — Checklist manual de release

Roteiro fixo, com valores mínimos, executado na mesma ordem. Para cada item: executar, conferir o recibo, conferir se apareceu em Posições/Carteira **sem recarregar**, e conferir se o Alfred descreve os mesmos números.

1. Comprar/Swap: R$ 10 SOL→USDC e volta.
2. Staking Clássico (bSOL): depósito mínimo, checar principal e rendimento; resgate.
3. Staking Premium (jitoSOL): idem.
4. Liquidez Zap-In: R$ 80 num par suportado; conferir passo a passo dos swaps; retirar.
5. Renda Real: Dólar Rendendo (Ondo USDY), Crédito Privado, Ouro Digital — investir e resgatar.
6. Ações tokenizadas: comprar e vender uma xStock.
7. Alfred texto: pedir cada operação acima por texto e conferir o modal (valor certo, botão clicável).
8. Alfred voz: mesma coisa por voz, conferir áudio e barge-in.
9. Rendimentos: perguntar "como estão meus rendimentos" e comparar número a número com a aba Posições.
10. WhatsApp/Telegram: gerar uma operação pendente e confirmar o link.

O resultado de cada rodada fica registrado numa tabela simples (data, item, ok/falhou, observação).

## Ordem de execução sugerida

1. Página `/diagnostico` (maior ganho imediato, pega quase toda falha de integração).
2. Testes automáticos das contas.
3. Checklist manual formalizado em documento dentro do projeto.

## Detalhes técnicos

- `/diagnostico` como rota React nova, sem tocar em nenhuma operação existente: só chama os hooks/serviços em modo leitura e cotação (`quote`), nunca `signAndSend`.
- Checagem de consistência lê `usePositionsSnapshot` e o mesmo payload montado em `useAlfredChat`, comparando campo a campo.
- Testes com Vitest (`src/**/*.test.ts`), sem rede: funções puras de `meteoraZapIn.ts`, `whaileFeeService.ts`, `moneyDisplay.ts`, `operationReceipt.ts`, `positionFirstSeen.ts`.
- Edge functions verificadas por HEAD/ping leve, sem consumir crédito de IA (Alfred responde a um payload de health-check curto).
- Nada de mock: se o serviço externo estiver fora, a linha fica vermelha em vez de fingir sucesso.

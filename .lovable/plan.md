
## Correção completa da Liquidez: saldos errados, seletor “Pagar com” instável e piscada ao abrir modal

### Objetivo
Arrumar os 3 problemas do fluxo de liquidez sem mexer no restante da plataforma:
1. saldos mostrados no modal e no Personal Portfolio não batem com o on-chain;
2. o seletor “Pagar com” abre e fecha rápido demais;
3. ao abrir o modal, a tela atrás dá uma piscada.

---

## 1) Unificar a leitura de saldo on-chain de verdade
### Problema identificado
Hoje os saldos usados pela liquidez e pelo portfolio nascem do `UnifiedWalletContext`, mas esse contexto ainda:
- usa RPC própria separada do util centralizado;
- faz fallback para RPC pública;
- mistura respostas de múltiplos RPCs;
- escolhe o maior saldo encontrado por token/SOL.

Isso pode inflar ou distorcer o saldo real e explica por que:
- o modal de liquidez mostra valores errados;
- o Personal Portfolio também fica divergente;
- o saldo pode não refletir exatamente a carteira on-chain naquele instante.

### O que mudar
**Arquivo:** `src/contexts/UnifiedWalletContext.tsx`
- remover o fallback para `api.mainnet-beta.solana.com`;
- parar de usar múltiplos RPCs com merge por “maior valor”;
- passar a usar a conexão canônica de `src/services/solana/rpc.ts`;
- manter a leitura de SOL + SPL, mas sempre a partir de uma única fonte RPC.

### Ajuste adicional para consistência
**Arquivo:** `src/hooks/useOnchainAssets.ts`
- manter `useOnchainAssets` como fonte única de verdade para a UI;
- adicionar helper por mint/endereço (ex.: `getAssetByAddress` ou `getAssetBalanceByMint`) para módulos que precisam de USDC/USDT por mint, não só por símbolo.

Resultado esperado:
- Personal Portfolio, My Wallet e Liquidez passam a olhar o mesmo saldo real;
- some a divergência entre modal e carteira on-chain.

---

## 2) Fazer o modal de liquidez usar a mesma fonte do Portfolio
### Problema identificado
O fluxo da liquidez ainda usa `useUnifiedWallet()` diretamente para:
- `solBalance`
- `tokens.find(...)` de USDC/USDT

Enquanto o resto da UI já trata `useOnchainAssets` como fonte oficial.

### O que mudar
**Arquivo:** `src/hooks/useMeteoraZapIn.ts`
- parar de derivar `usdcBalance` e `usdtBalance` direto de `tokens.find(...)`;
- passar a consumir os saldos vindos de `useOnchainAssets` (ou do helper novo por mint).

**Arquivo:** `src/components/earn/LiquidityZapInDialog.tsx`
- usar esses saldos unificados no bloco:
  - “Saldo: R$ ...”
  - validação de saldo insuficiente
  - auto-pick de moeda de pagamento
- ao abrir o modal, disparar refresh explícito do saldo on-chain antes de exibir o valor selecionável.

Resultado esperado:
- o saldo exibido em “Pagar com” bate com o que a wallet realmente tem;
- o modal bate com o Personal Portfolio.

---

## 3) Trocar o dropdown “Pagar com” por uma alternativa estável
### Problema identificado
O conflito é entre `Radix Dialog` + `Radix Select` em portal, especialmente em mobile. Já houve tentativa de segurar o fechamento via `onPointerDownOutside/onInteractOutside`, mas o comportamento continua ruim.

### Melhor alternativa
Como existem só 3 opções (`SOL`, `USDC`, `USDT`), o caminho mais robusto é **remover o dropdown** nesse modal e substituir por um seletor direto, sem portal:
- botões em grupo / segmented control;
- cada opção mostrando moeda + saldo;
- seleção visual clara.

### O que mudar
**Arquivo:** `src/components/earn/LiquidityZapInDialog.tsx`
- substituir o `Select` atual por um grupo de 3 botões/radio cards;
- manter desabilitado durante `isExecuting`;
- mostrar saldo por opção;
- destacar a opção escolhida com estilo de ativo.

Exemplo de UX:
```text
Pagar com
[ SOL ] [ USDC ] [ USDT ]
Saldo disponível da opção ativa
```

Por que isso é melhor:
- elimina o bug de abrir/fechar rápido;
- é mais rápido para mobile;
- evita conflito entre portal do select e portal do dialog;
- reduz complexidade do modal.

---

## 4) Remover a piscada da tela atrás ao abrir o modal
### Problema provável
A piscada ao fundo é compatível com combinação de:
- mount inicial do dialog;
- autofocus automático do Radix;
- animação de overlay/content;
- repaint da tela ao fundo no mobile.

### O que mudar
**Arquivo:** `src/components/earn/LiquidityZapInDialog.tsx`
- impedir autofocus automático ao abrir, se ele estiver provocando repaint/scroll jump;
- manter abertura do modal mais estável;
- se necessário, abrir o modal apenas depois do `selectedPool` já estar definido.

**Arquivo:** `src/components/ui/dialog.tsx`
- sem mudar o comportamento global à força;
- adicionar suporte opcional e isolado para este modal:
  - desabilitar animação de overlay/content só nele, ou
  - usar variante estável para modal de liquidez, ou
  - permitir `overlayClassName` / `contentClassName` / `disableOpenAnimation`.

### Direção recomendada
Aplicar a correção de forma isolada ao modal de liquidez:
- sem alterar todos os outros dialogs do app;
- remover fade/zoom apenas neste caso se isso for a origem da piscada.

Resultado esperado:
- ao clicar em “Depositar”, o modal abre sem a tela atrás piscar.

---

## 5) Validação final
### Conferências que serão feitas após a implementação
1. Abrir modal de liquidez e comparar saldo de:
   - SOL
   - USDC
   - USDT  
   com a wallet e o Personal Portfolio.

2. Confirmar que o seletor de pagamento:
   - não fecha sozinho;
   - permite trocar entre SOL/USDC/USDT normalmente no mobile.

3. Confirmar que ao abrir “Depositar”:
   - o fundo não pisca;
   - o modal entra estável.

4. Confirmar que nada disso altera:
   - withdraw;
   - posições;
   - demais dialogs;
   - abas fora de Liquidez.

---

## Arquivos a alterar
- `src/contexts/UnifiedWalletContext.tsx`
- `src/hooks/useOnchainAssets.ts`
- `src/hooks/useMeteoraZapIn.ts`
- `src/components/earn/LiquidityZapInDialog.tsx`
- `src/components/ui/dialog.tsx` (somente se necessário para variante isolada e sem impacto global)

---

## Resultado esperado depois do ajuste
- os saldos da liquidez passam a refletir o on-chain real;
- o Personal Portfolio fica consistente com a wallet real;
- o “Pagar com” deixa de quebrar porque deixa de depender do dropdown em portal;
- o modal abre sem a piscada no fundo.

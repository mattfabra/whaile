

## Plano: 3 Correções (Dropdown, Onboarding, Rendimentos Lending)

### CORREÇÃO 1 — Dropdown fecha rápido no modal "Pegar Emprestado"

**Problema**: O `Select` do Radix UI dentro de `Dialog` causa conflito de foco. A correção anterior (`position="popper"` + `z-[9999]`) não foi suficiente.

**Solução**: Substituir os componentes `Select` por um seletor customizado simples usando estado local e botões, eliminando o conflito Radix Dialog + Radix Select.

**Arquivo**: `src/components/lending/KaminoBorrowTab.tsx`
- Substituir os dois `<Select>` (collateral e borrow token) por um dropdown customizado com estado `open/closed` controlado manualmente
- Usar um `div` com `position: absolute` e `z-index` alto em vez do Radix Select
- Cada opção é um botão que ao clicar seleciona o valor e fecha o dropdown

### CORREÇÃO 2 — Onboarding "wallet em manutenção"

**Problema**: O `AccountCreationStep` foi completamente esvaziado. O código atual:
- Mostra "Sistema de wallet em manutenção"
- O botão "Criar com Email" está `disabled`
- Não importa nem usa `usePrivy()` ou `login()`
- É apenas um placeholder morto

**Solução**: Reescrever `AccountCreationStep` para usar Privy corretamente.

**Arquivo**: `src/components/onboarding/AccountCreationStep.tsx`
- Importar `usePrivy` de `@privy-io/react-auth`
- Usar `ready` do Privy para saber quando o SDK inicializou
- Enquanto `!ready`: mostrar loading "Carregando..."
- Quando `ready`: mostrar botão "Criar com Email" habilitado que chama `login()`
- Remover toda menção a "manutenção"
- Usar `useEffect` para detectar quando `authenticated` muda para `true` e extrair o endereço Solana do `user.linkedAccounts`, chamando `onComplete(address)`
- Adicionar subtítulo: "Crie sua carteira Whaile usando email ou Google. É rápido e gratuito."

### CORREÇÃO 3 — Melhorar exibição de rendimentos no Emprestar

**Arquivo**: `src/components/lending/KaminoLendingTab.tsx`
- Adicionar nota no topo (abaixo da descrição existente): "Os rendimentos variam conforme a demanda do mercado. Em períodos de alta, os juros tendem a subir significativamente."
- Para cada token na lista, adicionar lógica condicional:
  - Se token é USDC ou USDT e APY < 3%: exibir badge "Rendimento atual baixo — mercado com pouca demanda. Considere outras opções na área Renda Real."
  - Se token é BTC (Bitcoin) ou ETH (Ethereum): adicionar nota "Rendimento baixo mas seu ativo continua com potencial de valorização."
- Usar `KAMINO_TOKENS[token]` para determinar o tipo de token

### Arquivos modificados

1. `src/components/lending/KaminoBorrowTab.tsx` — Dropdown customizado
2. `src/components/onboarding/AccountCreationStep.tsx` — Reescrever com Privy
3. `src/components/lending/KaminoLendingTab.tsx` — Notas de rendimento


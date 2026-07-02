## Diagnóstico

O bug provavelmente não está no conteúdo da carteira, e sim no modo como ela é aberta no mobile:

- O botão `My Wallet` no `Header` hoje apenas faz `setWalletPanelOpen(true)` e abre um `Sheet`/drawer Radix.
- Já existe uma tentativa de bloquear o fechamento imediato (`onPointerDownOutside`), mas ela não resolveu no iPhone/celular.
- O projeto já tem rota `/wallet`, mas a página atual é apenas placeholder (“Sistema de wallet em manutenção”), então o botão continua dependendo do drawer.

## Plano de correção

1. **Transformar `/wallet` na experiência real da carteira**
   - Reutilizar o conteúdo/controles existentes do `MyWalletPanel` numa versão de página mobile-safe.
   - A página `/wallet` deixará de ser placeholder e passará a mostrar endereço, saldo, tokens, receber, enviar, histórico e ações da carteira.

2. **No celular, o botão `My Wallet` navegará para `/wallet`**
   - Em telas mobile, clicar em `My Wallet` fará `navigate('/wallet')`.
   - Isso elimina totalmente o problema do drawer abrir e fechar por evento de toque do iOS/Radix.

3. **No desktop, manter o drawer atual**
   - Em telas maiores, o comportamento continua como está: abre o painel lateral.
   - Assim não mudamos UX desktop desnecessariamente.

4. **Refatorar sem duplicar lógica financeira**
   - Extrair o conteúdo atual da carteira para um componente reutilizável, usado tanto pelo drawer quanto pela página `/wallet`.
   - Manter assinatura, envio, refresh de saldo e eventos `portfolio-updated` no mesmo fluxo.

5. **Validar o comportamento mobile**
   - Conferir em viewport mobile que o clique leva para `/wallet` e a página permanece aberta.
   - Conferir que o botão voltar retorna para Home e que o usuário consegue usar a carteira sem fechamento automático.

## Arquivos previstos

- `src/components/wallet/MyWalletPanel.tsx`
- `src/pages/Wallet.tsx`
- `src/components/layout/Header.tsx`

## Resultado esperado

No celular, clicar em `My Wallet` abre uma página estável da carteira e ela não fecha sozinha. No desktop, o painel lateral continua funcionando.
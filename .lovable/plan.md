
## Problema

Duas falhas na conversa com o Alfred:

1. **Endereço da carteira**: ele recusa entregar mesmo já recebendo `walletAddress` no payload. Trata como dado sensível quando na verdade é público (endereço Solana é feito para ser compartilhado, é o que o usuário usa para receber).
2. **Guia de navegação errado**: inventa passos ("clique em Receber/Depositar na tela inicial") porque não conhece as telas reais da Whaile (Home, Minha Carteira em `/wallet`, Earn, Lending, Settings, etc.).

Sua sugestão está correta: descrever as páginas e onde ficam os botões é a melhor forma. É determinístico, cabe no system prompt e não depende de o LLM adivinhar.

## Solução

Editar **`supabase/functions/alfred-chat/index.ts`** com duas adições no system prompt e um ajuste no bloco de contexto:

### 1. Injetar o endereço no contexto (bloco ATIVOS DO USUÁRIO)

Hoje o `walletAddress` chega na função mas não é exposto ao LLM. Adicionar no topo do bloco `ATIVOS DO USUÁRIO`:

```
CARTEIRA DO USUÁRIO: <endereço completo> (rede Solana — mesma para SOL, USDC, USDT, BTC/ETH wrapped, LSTs)
```

### 2. Regra explícita sobre endereço

Nova seção curta no prompt:

- Endereço Solana é **público** — pode e deve ser compartilhado quando o usuário pedir ("qual meu endereço", "me passa a carteira", "onde recebo", "quero depositar").
- Resposta padrão: mostrar o endereço completo em bloco monoespaçado + frase curta ("Esse é seu endereço na rede Solana. Serve para receber SOL, USDC, USDT e qualquer token Solana.") + oferecer copiar/QR via tela.
- O que **continua** sensível e nunca sai: seed phrase, chave privada, export key.

### 3. Mapa das telas da Whaile (guia de navegação)

Nova seção `NAVEGAÇÃO NA WHAILE` no prompt, cobrindo apenas o que existe de verdade no app. Descrição enxuta por página, com rota e principais ações. Cobertura:

- **Home (`/`)** — saudação com portfolio value, grid de ações, carrossel, barra do Alfred no rodapé.
- **Minha Carteira (`/wallet`)** — endereço + QR, enviar, receber, tokens, botão voltar.
- **Earn (`/earn`)** — Staking, Liquidez, Farming, Renda Real, aba Minhas Posições.
- **Emprestar (`/lending`)** — depositar USDT/SOL para render, tomar emprestado, resgatar.
- **Settings (`/settings`)** — perfil, username, WhatsApp, preferências.
- **Detalhes de token, Comprar cripto, etc.** — só entradas que o Alfred de fato precisa citar.

Regra associada: quando o usuário pedir "onde faço X" ou "não encontro Y", responder no formato:

```
Vai em <Nome da tela> (<rota ou como chegar pelo menu>).
Lá você <ação em 1 linha>.
```

Sem inventar botões. Se algo não estiver no mapa, dizer que não existe na Whaile em vez de chutar.

### 4. Regra dura contra respostas inventadas

Adicionar ao bloco de restrições:
- Nunca inventar nomes de botões, telas ou fluxos.
- Se não souber onde algo fica, dizer "não tenho certeza de onde fica isso — me confirma o que você quer fazer que eu te levo pelo caminho certo".

## Detalhes técnicos

Arquivo único alterado: `supabase/functions/alfred-chat/index.ts`.

- Em `buildUserAssetsContext` (linha ~1046+): receber e imprimir `walletAddress` como primeira linha do bloco quando existir.
- Passar `walletAddress` para essa função na chamada em ~1529.
- Adicionar seções `ENDEREÇO DA CARTEIRA` e `NAVEGAÇÃO NA WHAILE` no `SYSTEM_PROMPT`.
- Manter o tom concierge curto (regra dos 6 linhas já aprovada).

Sem mudanças em cliente, hooks ou UI.

## Fora do escopo

- Não vou mexer em fluxo de operações (swap, staking, liquidez, RWA, lending) — está tudo funcionando.
- Não vou adicionar deep links clicáveis do chat para as telas (pode virar próximo passo se quiser).

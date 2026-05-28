# Integração Alfred ↔ Telegram

Replicar no Telegram tudo que hoje existe no WhatsApp (Morning Call, resumo semanal, resumo do dia, alertas de preço, ordens condicionais) sem quebrar o canal WhatsApp atual. Telegram entra como **segundo canal**, mesma lógica.

---

## 1. Como você cria o bot (passo a passo seu, leva 2 min)

1. No Telegram, abra `@BotFather`
2. `/newbot` → nome: `Alfred Whaile` → username: `whaile_alfred_bot` (precisa terminar em `bot`)
3. BotFather devolve um **token** tipo `7912345678:AAH...`
4. `/setdescription`, `/setabouttext`, `/setuserpic` (opcional, mas recomendo: avatar do Alfred)
5. `/setcommands` — colar:
   ```
   start - Conectar minha conta Whaile
   portfolio - Ver meu portfólio agora
   precos - Cotações rápidas BTC/ETH/SOL
   alertas - Meus alertas ativos
   ajuda - Como funciona
   ```
6. Me manda o **token** quando estiver pronto — vou pedir como secret `TELEGRAM_BOT_TOKEN`

> Não vou usar o connector do Telegram do Lovable. O fluxo de bot pessoal funciona melhor com token direto (mais simples, sem gateway, webhook direto pro Supabase).

---

## 2. Banco de dados (1 migration)

**Nova tabela `telegram_connections`** — liga `chat_id` do Telegram ao `user_id` da Whaile:
- `user_id`, `telegram_chat_id` (bigint, único), `telegram_username`, `connected_at`, `is_active`
- RLS: usuário só vê/edita o próprio vínculo; service_role acessa tudo

**Nova tabela `telegram_pairing_codes`** — código temporário 6 dígitos pro fluxo de conexão:
- `code` (único), `user_id`, `expires_at` (10 min), `consumed`
- Acessada só por edge functions (service_role)

**Reaproveitar tabelas existentes** (sem mexer):
- `alfred_preferences` — adicionar colunas `telegram_enabled`, `telegram_morning_call`, `telegram_weekly_report`, `telegram_daily_summary`, `telegram_price_alerts`
- `conditional_orders` — já tem `whatsapp_notified`, adicionar `telegram_notified`
- `profiles` — adicionar `telegram_chat_id` (cache rápido, só pra header/UI)

---

## 3. Edge Functions (4 novas + ajuste em 2 existentes)

### Novas
1. **`telegram-webhook`** (`verify_jwt=false`) — recebe TODAS as mensagens do bot. Roteador:
   - `/start CODIGO` → consome `telegram_pairing_codes`, cria `telegram_connections`, responde "Conectado ✅"
   - `/start` (sem código) → "Vá em Configurações → Conectar Telegram na Whaile"
   - `/portfolio`, `/precos`, `/alertas`, `/ajuda` → respostas diretas
   - **Mensagem livre** → encaminha pro `alfred-chat` (mesmo cérebro do chat web), responde no Telegram. Reaproveita TODA a inteligência do Alfred.
2. **`telegram-generate-code`** — usuário logado pede código de pareamento, devolve 6 dígitos
3. **`telegram-send`** — utilitária interna (igual ao `send-whatsapp`), usada pelos schedulers
4. **`telegram-set-webhook`** — você roda 1x pra registrar o webhook no Telegram (eu chamo pra você)

### Ajustes em existentes
- **`morning-call`** — depois de mandar WhatsApp, se `telegram_enabled`, manda também via `telegram-send`. Mesma mensagem (markdown do Telegram em vez de markdown do WhatsApp — pequena diferença de sintaxe)
- **`price-monitor`** — idem, dispara Telegram quando ordem/alerta bate

---

## 4. UI (mínimo necessário)

**Nova seção em Configurações → Notificações:**
- Card "Telegram" ao lado do card WhatsApp existente
- Estado desconectado: botão "Conectar Telegram" → modal mostra código 6 dígitos + link `https://t.me/whaile_alfred_bot?start=CODIGO` (deep link já preenche o `/start CODIGO`)
- Estado conectado: mostra `@username`, toggles (Morning Call / Resumo semanal / Resumo diário / Alertas de preço), botão "Desconectar"

**Sem mudanças** em outras telas — todo o resto do app continua igual.

---

## 5. Diferenças Telegram vs WhatsApp (técnicas, mas importantes)

| | WhatsApp (Z-API) | Telegram |
|---|---|---|
| Custo | Pago (chip + Z-API) | Grátis |
| Risco de ban | Médio | Zero (API oficial) |
| Formatação | `*negrito*` `_itálico_` | `*negrito*` `_itálico_` (MarkdownV2) ou HTML |
| Deep links | Não tem | `t.me/bot?start=PARAM` ← usa pra pareamento e ordens condicionais |
| Botões inline | Não | **Sim** — botões "Confirmar / Cancelar" direto na mensagem da ordem condicional |

Vou aproveitar **botões inline** nos alertas de ordem condicional: usuário clica "Abrir na Whaile" e cai direto na tela de confirmação Privy.

---

## 6. Ordem de implementação

1. Você cria o bot no BotFather e me manda o token (eu peço como secret)
2. Migration: `telegram_connections` + `telegram_pairing_codes` + colunas em `alfred_preferences`/`conditional_orders`/`profiles`
3. Edge functions: `telegram-webhook`, `telegram-send`, `telegram-generate-code`
4. Eu rodo `telegram-set-webhook` 1x apontando pro `telegram-webhook`
5. UI: card "Telegram" em Configurações
6. Ajuste `morning-call` e `price-monitor` pra disparar pros dois canais

---

## Plano técnico resumido

- **Schedulers já existem** (`morning-call` roda via cron, `price-monitor` idem) — só adiciono fanout pra Telegram
- **Inteligência do Alfred não duplica** — webhook do Telegram chama `alfred-chat` internamente
- **Segurança**: `/start CODIGO` valida contra `telegram_pairing_codes` (10 min, single-use). Ordens condicionais **continuam exigindo assinatura Privy no app** — Telegram só notifica e linka, nunca executa
- **WhatsApp não é tocado** — continua funcionando paralelamente

---

## O que preciso de você

1. **Confirma o plano** (ou ajusta o que quiser)
2. **Cria o bot no BotFather** e me manda o token quando estiver pronto
3. Me confirma o **username do bot** (pra eu hardcodar o link `t.me/<username>?start=...` na UI)

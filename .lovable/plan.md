## Objetivo

Encurtar e simplificar as respostas do Alfred quando o usuário clica nas pills educacionais/informativas ("Me ensine sobre...", "Produtos", "Meu rendimento", "Trocar moedas", "Quero investir", "Fazer staking"). Hoje a resposta educacional vem longa, com jargão e várias camadas — precisa ficar curta, em linguagem de leigo, sem soar chata para quem já sabe um pouco.

## O que muda

### 1. `supabase/functions/alfred-chat/index.ts` — regras novas no system prompt

Adicionar um bloco explícito **"RESPOSTAS EDUCACIONAIS / EXPLICATIVAS"** com regras duras:

- Máximo **6 linhas no total** (contando título + bullets).
- Linguagem de conversa com amigo: nada de "sistema financeiro construído com tecnologia blockchain", "provedor de liquidez (LP)", "pool", "validar transações". Trocar por analogias simples ("é tipo poupança de cripto", "você empresta e recebe juros", "junta duas moedas e ganha uma parte das taxas").
- Formato fixo para "me ensine / me explica":
  - 1 linha de abertura direta (sem "Beleza!", sem repetir a pergunta).
  - Até 3 bullets, **1 linha cada**, no padrão: `• **Nome** — o que é em 1 frase simples (rende ~X% a.a.).`
  - 1 linha final curta perguntando o que quer explorar. Nada de "quer configurar alertas".
- Proibido: parágrafos explicativos, parênteses com definições longas, "Finanças Descentralizadas", "títulos do Tesouro americano" sem tradução ("Tesouro dos EUA, tipo Tesouro Direto brasileiro").
- Mesmo teto de 6 linhas vale para "Me explica os produtos da Whaile".

Adicionar também um exemplo bom e um exemplo ruim (o texto atual do usuário como "ruim") direto no prompt, para o modelo calibrar.

### 2. Pills em `src/components/home/HomeAlfredChat.tsx` e `AlfredCompactLauncher.tsx`

Reescrever a mensagem enviada pelas pills educacionais para já pedir resposta curta e simples, o que ajuda o modelo mesmo quando o system prompt for ignorado:

- "📚 Me ensine sobre..." → `"Me explica de forma bem simples e curta o que é DeFi, staking e como ganhar rendimentos com cripto"`
- "❓ Produtos" → `"Me explica de forma bem simples e curta quais são os produtos da Whaile"`

As outras pills (rendimento, trocar, investir, staking) já disparam fluxos operacionais e não precisam mudar de texto — só se beneficiam do novo limite de 6 linhas.

### 3. Verificação

Depois de aplicar, testar clicando nas duas pills educacionais e conferir que:
- A resposta cabe em ~6 linhas.
- Não usa jargão sem tradução.
- Termina com uma pergunta curta de próximo passo.

## Fora do escopo

- Nada muda em fluxos de operação (swap, staking, liquidez, RWA, lending). Todos os templates de JSON e execução ficam iguais.
- Sem mudanças de UI/estilo do chat.
# Teste de carga e plano de lançamento da Whaile

## O que é o teste de carga
Um programa abre muitos acessos simultâneos ao site e mede quanto tempo cada
tela demora, a partir de quantas pessoas começa a ficar lenta e em que ponto
aparecem erros. O resultado é um número prático: quantas pessoas a Whaile
atende ao mesmo tempo com boa velocidade.

O teste roda **somente em leituras**. Nenhuma operação financeira é executada.

## Como rodar

```bash
# 50 pessoas simultâneas
BASE_URL=https://whaile.com.br LEVEL=50 k6 run scripts/load-test.k6.js

# 200 e depois 500
LEVEL=200 k6 run scripts/load-test.k6.js
LEVEL=500 k6 run scripts/load-test.k6.js
```

Para incluir as funções de leitura do servidor, passe também
`SUPABASE_ANON_KEY=<chave pública>`.

## O que olhar no resultado
- `http_req_failed`: precisa ficar abaixo de 5%.
- `http_req_duration p(95)`: até 3 segundos é aceitável.
- O nível em que esses dois estouram é o limite atual da plataforma.

## Etapas seguintes ao teste
1. Blindar os limites do banco e das funções (aviso automático em 70% do teto).
2. Corrigir só os gargalos que o teste apontar e repetir a medição.
3. Instalar o funil de uso: entrou, conectou carteira, investiu, voltou em 7 dias.
4. Rodada fechada com 30 pessoas, com conversa individual com pelo menos 10.
5. Ajustes e segunda rodada com 100 pessoas.
6. Abertura ampla apenas quando a plataforma aguentar o dobro da maior rodada.

## Capacidade dos serviços externos

O teste de 200 pessoas já realizado comprovou apenas as páginas públicas: 0% de
erros e 95% das respostas em até 270 ms. Ele não comprova sozinho login,
Alfred, saldos, cotações ou leituras de investimentos.

| Serviço | Uso na Whaile | Situação para lançamento |
|---|---|---|
| Lovable | site e publicação | páginas públicas aprovadas no teste de 200 pessoas |
| Supabase | banco, login e funções | histórico recente sem erros, mas falta teste autenticado concorrente |
| Privy | login e assinatura da carteira | depende do limite contratado; confirmar o plano antes da rodada de 100 pessoas |
| Helius | saldos, posições e envio na Solana | ponto crítico; o plano define de 10 a 500 leituras por segundo |
| Jupiter | preços e cotações de troca | ponto crítico; o plano define de 0,5 a 150 leituras por segundo |
| Lovable AI Gateway | respostas e voz do Alfred | limite público de concorrência não informado; medir custo, primeiro texto e erros |
| Tavily | notícias atuais do Alfred | 100 buscas/min na chave de desenvolvimento ou 1.000/min na de produção |
| Kamino | Emprestar e posições | limite público não informado; validar com teste somente leitura |
| Z-API | Alfred e avisos no WhatsApp | limite da instância não é público; confirmar diretamente com o fornecedor |
| MoonPay | adicionar e sacar fundos | risco técnico baixo na Whaile; limites comerciais e de identidade são da MoonPay |

### Testes que faltam antes de abrir amplamente

1. Rodar carga autenticada somente de leitura em 30, 100 e 200 pessoas.
2. Medir separadamente Supabase, Helius, Jupiter, Alfred, Tavily e Kamino.
3. Confirmar nos painéis os planos ativos de Privy, Helius, Jupiter, Tavily e Z-API.
4. Criar avisos em 70% da cota e em respostas 429, 5xx ou lentidão acima do limite.
5. Fazer teste controlado do Alfred com perguntas simples e de mercado, sem executar operações.
6. Fazer um ensaio de operações em baixa quantidade e com autorização separada; nunca no teste de carga.

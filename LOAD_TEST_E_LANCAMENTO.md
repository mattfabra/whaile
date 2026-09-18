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

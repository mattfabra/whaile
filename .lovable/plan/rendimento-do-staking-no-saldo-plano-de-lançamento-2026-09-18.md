# Rendimento do staking no saldo + plano de lançamento

## Parte 1 — O rendimento precisa aparecer no saldo total

Você está certo: o saldo total tem que ser **principal + rendimento**.

Como está hoje no código: o total já soma a posição de staking pelo valor atual em SOL (que inclui o rendimento). Ou seja, a conta está certa, mas o número na tela pode continuar parado por três motivos:

1. **Cotação travada**: a correção da cotação dos tokens de staking (bSOL/jitoSOL) foi feita agora há pouco. Se a cotação voltar a falhar, o valor volta a encolher e o rendimento some de novo.
2. **Valor guardado da visita anterior**: o saldo grande é mostrado primeiro a partir de um valor salvo na sessão, e só depois é recalculado. Se o recálculo não termina (uma leitura pendente), você continua vendo o número antigo.
3. **Piso pelo principal**: quando a leitura on-chain vem menor que o valor investido, o app mostra o investido — o que esconde variações reais.

O que será feito:

- Verificar, com a sua carteira real, o valor lido on-chain, a cotação usada e o total final, e conferir se `principal + rendimento` bate com o saldo exibido.
- Fazer o saldo salvo expirar assim que a posição de staking for relida, para nunca mostrar número velho.
- Garantir que, se a cotação falhar, o app não substitua por um valor antigo fixo: ou usa a cotação real, ou mantém a última válida, e nunca zera o rendimento.
- Exibir o rendimento também de forma explícita no card de staking (investido, vale hoje, rendimento), para você conferir a soma na hora.

Nada de depósito, resgate ou assinatura é alterado — só leitura e exibição.

## Parte 2 — Plano para abrir a Whaile para mais gente

### Passo 0: O que é teste de carga
É simular muitas pessoas usando a Whaile ao mesmo tempo, com um programa que abre centenas de acessos simultâneos e mede: quanto tempo cada tela demora, a partir de quantas pessoas começa a ficar lenta, e em que ponto dá erro. O resultado é um número prático: "a Whaile atende hoje X pessoas ao mesmo tempo com boa velocidade".

Importante: o teste roda só em leituras (abrir páginas, consultar preços, carregar saldo). Nenhuma operação financeira real é disparada.

### Passo 1: Teste de carga (semana 1)
Rodar em três níveis — 50, 200 e 500 pessoas simultâneas — medindo página inicial, Investir, Comprar e o chat do Alfred. Entregável: relatório com o limite atual e a lista dos pontos que travam primeiro.

### Passo 2: Blindar os limites do banco e das funções (semana 1-2)
A Whaile já ficou "carregando para sempre" uma vez porque o banco bateu no teto de uso. Ações: aumentar o teto, reduzir consultas repetidas, e criar um aviso automático quando o uso passar de 70% do limite. Objetivo: nunca mais cair por consumo.

### Passo 3: Corrigir os gargalos encontrados (semana 2)
Atacar só o que o teste apontou: consultas lentas, chamadas repetidas de preço, telas que recarregam sozinhas. Depois, repetir o teste para confirmar a melhora com números antes/depois.

### Passo 4: Medir o que as pessoas fazem (semana 2)
Antes de abrir, instalar a medição do funil: quantos entram, quantos conectam carteira, quantos chegam a investir, quantos voltam em 7 dias, e onde desistem. Sem isso, você abre para 100 pessoas e não aprende nada.

### Passo 5: Rodada fechada — 30 pessoas (semana 3)
Abrir para 30 pessoas do Instagram, com convite individual. Acompanhar cada uma, conversar com pelo menos 10 por mensagem ou chamada. Perguntas: o que te confundiu, o que te impediu de investir, o que faltou.

### Passo 6: Ajustes e segunda rodada — 100 pessoas (semana 4-5)
Corrigir o que apareceu na rodada de 30. Abrir para 100. Conferir se o funil melhorou (mais gente chegando a investir) e se o sistema aguentou sem lentidão.

### Passo 7: Abertura ampla (semana 6 em diante)
Só depois que: o sistema aguentar o dobro da maior rodada no teste, a taxa de quem investe estiver estável, e nenhum erro grave aparecer por duas semanas. Aí sim divulgação aberta no Instagram, em lotes semanais.

### Sinais para parar e corrigir antes de crescer
- Mais de 5% de erros em qualquer tela.
- Saldo ou rendimento exibido errado para qualquer pessoa.
- Uso do banco acima de 70% do limite.
- Menos de 1 em cada 10 visitantes chegando a investir — nesse caso o problema é de produto, não de capacidade.

## Detalhes técnicos
- Teste de carga com k6 apontando para as rotas públicas e as funções de leitura (`crypto-price-proxy`, `apy-rates`, `jupiter-proxy`), sem tocar em `dex-real-swap`, `kamino-ktx` ou qualquer rota de assinatura.
- Invalidar `portfolioCache` no evento de refresh de posições de staking.
- Em `lstExchangeRate.ts`, manter a última taxa válida em cache em vez de cair para constante.
- Métricas de funil via tabela `analytics` já existente.

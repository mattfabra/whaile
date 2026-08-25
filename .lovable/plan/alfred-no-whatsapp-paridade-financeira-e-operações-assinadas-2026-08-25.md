# Alfred no WhatsApp: paridade financeira e operações assinadas

## Objetivo
Fazer o Alfred responder no WhatsApp com os mesmos números e formato do chat da Whaile e tornar o link do WhatsApp um ponto real de revisão, assinatura e execução das operações.

## Implementação

1. **Unificar o snapshot financeiro usado pelo Alfred**
   - Evoluir o snapshot do servidor para enriquecer os saldos on-chain com símbolos e preços atuais em BRL.
   - Calcular separadamente:
     - saldo da carteira;
     - valor atual das posições ativas;
     - saldo total, carteira + posições;
     - investido, valor atual e rendimento de cada posição.
   - Consultar as posições de staking, liquidez, RWA e Emprestar pelas mesmas fontes on-chain e registros de custo usados pelos cards.
   - Não somar saldo livre ao responder “quanto tenho investido”. Usar saldo livre + posições somente para “saldo total” ou “portfólio total”.

2. **Preservar a base investida no servidor**
   - Corrigir os executores do Alfred para gravarem `amount_brl` em novos aportes de staking e liquidez, como os fluxos manuais já fazem.
   - Corrigir os registros ativos antigos afetados que não possuem base em reais, usando os valores já consolidados nos cards, para que WhatsApp e site partam da mesma base.
   - Manter rendimento como valor atual menos base investida no staking/RWA e como taxas on-chain no caso de liquidez.

3. **Padronizar as respostas financeiras**
   - Reforçar no Alfred a distinção entre “investido”, “saldo da carteira” e “saldo total”.
   - Usar no WhatsApp o mesmo modelo de resposta do site, com nome, total correto das posições, investido, valor atual e rendimento.
   - Remover respostas incompletas em unidades “A/B” quando os símbolos reais do par estiverem disponíveis.

4. **Corrigir o link “operação não encontrada” com acesso seguro entre dispositivos**
   - Gerar um token aleatório de uso único no link e armazenar somente seu hash na operação pendente.
   - Criar uma Edge Function protegida para carregar e consumir a operação pelo par `id + token`, sem depender da sessão anônima criada em outro aparelho.
   - Validar expiração, status, usuário e endereço da carteira antes de permitir assinatura.

5. **Executar a operação de verdade após a assinatura**
   - Substituir a tela atual, que apenas marca a operação como confirmada, pela reutilização do executor canônico do Alfred.
   - Consumir a operação pendente somente depois que a transação for assinada e enviada com sucesso.
   - Manter o modal específico de Zap-In para liquidez e o mesmo executor já usado no chat para:
     - swaps de criptomoedas e ações tokenizadas;
     - BlazeStake SOL e Jito Staked SOL;
     - todos os pares de liquidez suportados;
     - Dólar Rendendo, Crédito Privado Americano e Ouro Digital;
     - Emprestar SOL e USDT.
   - Exibir recibo real com assinatura/transação ou erro acionável, sem declarar sucesso antes da execução.

## Segurança e validação
- O token bruto ficará apenas no link; o banco receberá somente o hash.
- A carteira ativa deverá ser exatamente a carteira que originou a operação.
- O link continuará expirando em 15 minutos e será de uso único.
- A Edge Function validará entradas e nunca enviará chaves privilegiadas ao navegador.

## Verificação
- Comparar no mesmo usuário as respostas “quanto tenho investido” e “qual meu saldo total” no site e no WhatsApp.
- Testar link em outro navegador/dispositivo, expiração, reutilização e carteira divergente.
- Testar ao menos um fluxo de preparação por categoria e confirmar que todos chegam ao executor correto; executar transação real apenas com confirmação explícita do usuário na carteira.

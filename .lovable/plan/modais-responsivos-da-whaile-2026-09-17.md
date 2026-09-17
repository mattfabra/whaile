# Modais responsivos da Whaile

## Objetivo
Aplicar o padrão visual anexado a todas as etapas de operação da Whaile, além de **Adicionar fundos** e **Conecte a Whaile no WhatsApp**.

- No celular: abrir como painel inferior, com alça, movimento vertical e rolagem interna.
- No desktop: manter abertura como janela central.
- Preservar exatamente textos, campos, valores, avisos, botões, estados de carregamento e regras atuais.
- Não alterar assinaturas, transações, validações, taxas, callbacks, notificações ou integrações.

## Implementação
1. Criar uma camada visual compartilhada baseada no modelo enviado, reutilizando as estruturas de janela e painel inferior já instaladas na Whaile.
2. Migrar somente a estrutura externa das janelas operacionais:
   - trocar, comprar e vender;
   - investir e resgatar em Staking, Farming, Liquidez e Renda Real;
   - emprestar, resgatar e demais etapas de crédito;
   - confirmações do Alfred no site;
   - adicionar e sacar fundos;
   - conectar ou desconectar o WhatsApp.
3. Manter o conteúdo interno de cada janela no próprio componente atual, sem reescrever sua lógica.
4. Preservar bloqueios de fechamento durante operações em andamento e o comportamento especial de cancelamento já existente.
5. Padronizar somente apresentação: altura máxima, rolagem, espaçamento, cantos, alça móvel, sobreposição e animações.

## Validação
- Conferir celular e desktop nas principais janelas de cada grupo.
- Confirmar que campos e botões continuam presentes e com os mesmos textos.
- Confirmar que abrir, fechar, cancelar e estados de carregamento continuam funcionando.
- Rodar as verificações existentes do projeto, sem executar operações financeiras reais.

## Limite de segurança
Nenhuma função que prepara, assina, envia, confirma ou registra operações será modificada. A alteração ficará restrita à camada de apresentação dos modais.

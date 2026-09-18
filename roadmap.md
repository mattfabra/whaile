# Roadmap

- [ ] Corrigir vínculo da carteira Phantom no empréstimo sem alterar a operação financeira
- [ ] Fazer o fundo desfocar levemente em todos os painéis e janelas
- [ ] Otimizar integralmente a latência do Alfred no site e WhatsApp
  - [x] Medir o fluxo atual e localizar os gargalos
  - [ ] Reduzir o tempo até o primeiro texto sem perder precisão
  - [ ] Enxugar contexto, histórico e processamento duplicado
  - [ ] Adicionar métricas por etapa, modelo e tokens
  - [ ] Comparar latência antes e depois
- [x] Corrigir cotação do staking que encolhia o valor e zerava o rendimento
- [ ] Plano de capacidade e validação com novos usuários
  - [x] Teste de carga somente leitura (200 simultâneos: 0% erro, p95 270ms)
  - [ ] Blindar limites do banco e das funções, com aviso em 70% do teto
  - [ ] Funil de uso: entrou, conectou carteira, investiu, voltou em 7 dias
  - [ ] Rodada fechada com 30 pessoas e conversas individuais
  - [ ] Segunda rodada com 100 pessoas e abertura ampla depois
- [x] Rendimento do staking somado ao saldo total sem valor defasado em cache
- [ ] Validar fluxos sem executar operações financeiras reais

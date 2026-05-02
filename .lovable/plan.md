## Diferença entre Liquidez e Farming (Cofres Automáticos)

Tecnicamente, **os dois usam Meteora DLMM** — a infraestrutura on-chain é a mesma. A diferença está no **comportamento do rendimento** e na **experiência**:

| | **Liquidez** (StandardLiquidity) | **Cofres Automáticos** (Farming) |
|---|---|---|
| **Protocolo** | Meteora DLMM | Meteora DLMM |
| **Como rende** | Você ganha **fees de swap** dos traders. Os fees ficam acumulados separados — você precisa "Sacar rendimento" manualmente. | Mesmos fees de swap, mas **reinvestidos automaticamente** (auto-compound) na própria posição, aumentando o principal. |
| **Mostra rendimento?** | Sim, separado: "Rendimento: +X TOKEN" | Não aparece separado — vai direto pro saldo principal (juros sobre juros). |
| **Para quem** | Quem quer **ver** o rendimento pingando e decidir quando colher. | Quem quer **deixar render sozinho**, tipo poupança automática. |
| **Flag no DB** | `farming_deposits.auto_compound = false` (com prefixo `liq-` no pool name) | `farming_deposits.auto_compound = true` (sem prefixo) |

**Resumo simples para o usuário:** *"Liquidez = você colhe os frutos. Cofre Automático = a árvore replanta as sementes sozinha."*

Em termos de APY bruto eles são equivalentes (mesma pool, mesmos fees), mas o **Cofre rende mais no longo prazo** porque os fees viram principal e voltam a render.

---

## O que vou implementar

Atualmente em `Posicoes.tsx` (linhas 323-354), o card de Farming só tem **"Resgatar tudo"**. Vou expandir para a paridade com Liquidez + a função de Cofre.

### Mudanças no card "Meus Cofres Automáticos" (renomear de "Meus Grupos de Investimento")

1. **Mostrar rendimento acumulado** (fees pendentes que ainda não foram compostos), usando `farming.poolEarnings` se disponível ou indicador "Auto-reinvestindo" quando zero.
2. **Três botões de ação** (mesmo padrão visual do card de Liquidez):
   - **"Adicionar mais"** → abre `FarmingZapInDialog` já existente, pré-selecionado no pool da posição
   - **"Sacar rendimento"** → chama `farming.claimOnly(poolKey)` (já implementado no hook, só não exposto na UI de Posições)
   - **"Resgatar tudo"** → mantém o `farming.withdraw` atual (variant destructive)
3. **Badge "Auto-Reinveste"** abaixo do par, deixando claro o diferencial vs Liquidez.
4. **Estado de loading** correto: desabilitar botões quando `farming.isWithdrawing` ou `farming.isClaiming`.
5. **Tooltip/texto explicativo** curto: *"Os rendimentos são reinvestidos automaticamente. Use 'Sacar rendimento' para retirar só os ganhos sem fechar a posição."*

### Pré-seleção no FarmingZapInDialog
Adicionar prop opcional `initialPoolKey` em `FarmingZapInDialog.tsx` para que ao clicar "Adicionar mais" o dialog abra já com o pool certo selecionado. Usar state local em `Posicoes.tsx` (`addMoreTarget`) similar ao `withdrawTarget` da liquidez.

### Refresh
Após qualquer ação (claim, deposit, withdraw), chamar `refreshAll()` para atualizar saldos.

---

## Arquivos afetados

- **`src/components/earn/Posicoes.tsx`** — reescrever a seção Farming (linhas 323-354), adicionar state `addMoreFarmingTarget`, montar o `FarmingZapInDialog` no final.
- **`src/components/earn/FarmingZapInDialog.tsx`** — aceitar prop `initialPoolKey?: string` para pré-seleção.

Nenhuma mudança em hooks ou serviços — `claimOnly`, `withdraw` e o zap-in já existem.

---

## Sobre a explicação ao usuário

Posso também adicionar um pequeno card explicativo no topo da seção Cofres ("Como isso funciona?") só na primeira vez que houver posição — me avise se quiser incluir, mas por padrão vou deixar enxuto pra não poluir.
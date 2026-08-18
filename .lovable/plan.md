# Refresh visual: cor, tipografia, botões, ícones e mascotes

Ajuste puramente estético. Nenhum layout, espaçamento, fluxo, operação, Alfred ou integração muda.

## 1. Paleta

- Novo accent `#BFDDF3` aplicado nos tokens `--primary`, `--accent` e `--ring` (em HSL) no `src/index.css`.
- `--primary-foreground` / `--accent-foreground` passam para um tom escuro (`#0B0F14`) para contraste correto sobre o azul claro.
- Fundo escuro atual mantido intacto. Verde/vermelho de ganho/perda mantidos.
- `ThemeManager` continua podendo sobrescrever cor custom do usuário (sem mudança de lógica).

## 2. Tipografia

- Importar **General Sans** (Fontshare) no `index.html`, com fallback para a stack atual do sistema.
- Definir `fontFamily.sans` no `tailwind.config.ts` para a nova fonte (mesmos tamanhos de hoje).
- Ajustes de hierarquia limitados a peso: valores monetários grandes em 700; texto de apoio em 400/500 com `text-muted-foreground` (cinza-azulado, via ajuste do token `--muted-foreground`). Nenhum `text-*` de tamanho é alterado.

## 3. Botões

Somente o `cva` em `src/components/ui/button.tsx`:

- `default` (primário): fundo `#BFDDF3` sólido, texto escuro, hover ~12% mais escuro (mesmo matiz), `rounded-xl`.
- `outline`/`secondary`: contorno azul claro, fundo translúcido, texto azul claro, mesmo raio.
- Tamanhos (`h-10`, `h-11`, paddings) permanecem exatamente iguais.

## 4. Ícones

O projeto já usa Lucide (set outline consistente) — nenhum ícone é trocado, removido ou adicionado. Apenas ícones em estado ativo/destacado passam a herdar a nova cor de accent via tokens.

## 5. Mascote baleia no login/onboarding

Novo componente `src/components/mascot/WhaleMascot.tsx` (SVG + CSS, sem libs):

- estados: `idle`, `looking` (olha para o campo em foco), `shy` (olhos cobertos no campo de senha), `confused` (erro), `happy` (sucesso).
- Inserido em `src/pages/Auth.tsx` e `src/components/onboarding/AccountCreationStep.tsx` como elemento visual acima do bloco existente, sem alterar posição/tamanho dos campos nem a lógica de autenticação (apenas handlers `onFocus`/`onBlur` que trocam um estado visual local).

## 6. Bolha do Alfred = mascote redondo

Novo `src/components/mascot/AlfredOrb.tsx`: círculo azul da Whaile com dois "olhos" claros, replicando as expressões enviadas (normal, atento, piscando, olhando de lado, pensando) via SVG animado por CSS.

- Substitui o ícone `MessageCircle` no botão flutuante do `AlfredFloatingWidget` e o avatar do assistente no `AlfredChatPanel`.
- Mesmo tamanho (14x14 / 6x6) e mesma posição. Expressão muda apenas conforme estado já existente (ocioso, digitando/streaming, resposta concluída) — sem novos estados de chat nem mudança de comportamento.

## Notas técnicas

- Arquivos tocados: `index.html`, `src/index.css`, `tailwind.config.ts`, `src/components/ui/button.tsx`, `src/pages/Auth.tsx`, `src/components/onboarding/AccountCreationStep.tsx`, `src/components/alfred/AlfredFloatingWidget.tsx`, `src/components/alfred/AlfredChatPanel.tsx`, e dois componentes novos de mascote.
- Nenhum serviço, hook de operação, edge function ou prompt do Alfred é alterado.
- Se algum ajuste exigir mexer em layout/espaçamento, ele é reportado em vez de aplicado.

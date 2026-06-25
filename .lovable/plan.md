## Problema
No iOS, o Safari faz zoom automático quando o usuário foca um `<input>`/`<textarea>` cujo `font-size` computado é menor que 16px. Vários inputs do app (incluindo o campo do Alfred em `AlfredCompactLauncher`, `HomeAlfredChat` e `AlfredChat`) usam classes Tailwind como `text-sm` (14px) ou `md:text-sm`, disparando o zoom.

## Correção (mínima e global)
Adicionar uma regra CSS global em `src/index.css` que força `font-size: 16px` em `input`, `textarea` e `select` apenas em viewports mobile (`max-width: 640px`). Assim:

- Resolve de uma vez o Alfred e qualquer outro input do app no iPhone.
- Não muda nada no desktop (continua usando `text-sm`).
- Não toca em lógica de negócio, nem em componentes.

### Trecho a adicionar em `src/index.css` (dentro de `@layer base`)
```css
@media (max-width: 640px) {
  input,
  textarea,
  select {
    font-size: 16px !important;
  }
}
```

O `!important` é necessário para sobrescrever utilitários do Tailwind (`text-sm`, `text-xs`) que estão aplicados diretamente nos elementos.

## Verificação
Após a build, abrir a Whaile no iPhone, tocar no campo do Alfred e confirmar que o teclado abre sem zoom. Conferir também outros inputs (busca, formulários de empréstimo) — devem continuar visualmente iguais no desktop.

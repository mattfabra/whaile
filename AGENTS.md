Use Plus Jakarta Sans (self-hosted via @fontsource) as the app-wide sans font stack; colors live only as HSL tokens in index.css so palette changes stay centralized.
Keep the Home chat mounted once at the bottom of the viewport and move action cards into its previous column; this preserves chat state and financial operations while only changing presentation.
- Transições de página não podem deixar filter/transform persistente no wrapper de rota: vira containing-block e faz elementos fixed (chat do rodapé, header) rolarem com a página.
Keep the Home portfolio chart on real wallet snapshots and snap the interactive cursor to actual samples; visual interactions must not imply fabricated financial history.
- alfred-chat usa Claude (Anthropic: claude-haiku-4-5 em texto e voz, com prompt caching da parte fixa das instruções) como motor único, sem fallback; o stream é normalizado para o protocolo antigo para preservar contratos de operação no site e WhatsApp.

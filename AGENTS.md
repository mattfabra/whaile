Use the F37 Zagma family as the app-wide sans font stack, with a system fallback until licensed webfont files are supplied; this preserves the requested typography without redistributing unlicensed font files.
Keep the Home chat mounted once at the bottom of the viewport and move action cards into its previous column; this preserves chat state and financial operations while only changing presentation.
- Transições de página não podem deixar filter/transform persistente no wrapper de rota: vira containing-block e faz elementos fixed (chat do rodapé, header) rolarem com a página.
Keep the Home portfolio chart on real wallet snapshots and snap the interactive cursor to actual samples; visual interactions must not imply fabricated financial history.
- Motor Claude (alfred-claude-chat) é rota experimental paralela: nunca redirecionar produção para ela; operações saem como confirmation_required com dryRun:true e o frontend nunca executa.

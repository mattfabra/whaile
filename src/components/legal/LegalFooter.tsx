import React from 'react';

export const LegalFooter: React.FC = () => (
  <footer className="space-y-2 pt-2 text-center text-xs text-muted-foreground">
    <p>
      whaile · WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA · CNPJ 69.329.533/0001-18 · Solana Mainnet ·{' '}
      <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">
        matfabra@whaile.com.br
      </a>
    </p>
    <nav aria-label="Links legais" className="flex flex-wrap items-center justify-center gap-2">
      <a href="/about" className="text-primary hover:underline">Sobre</a>
      <span aria-hidden="true">·</span>
      <a href="/terms" className="text-primary hover:underline">Termos de Uso</a>
      <span aria-hidden="true">·</span>
      <a href="/privacy" className="text-primary hover:underline">Política de Privacidade</a>
      <span aria-hidden="true">·</span>
      <a href="/riscos" className="text-primary hover:underline">Aviso de Riscos</a>
    </nav>
  </footer>
);

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';

export const LegalFooter: React.FC = () => {
  const { t } = useLanguage();

  return (
    <footer className="space-y-2 pt-2 text-center text-xs text-muted-foreground">
      <p>
        whaile · WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA · CNPJ 69.329.533/0001-18 · Solana Mainnet ·{' '}
        <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">
          matfabra@whaile.com.br
        </a>
      </p>
      <nav aria-label={t("legalFooter.navAria")} className="flex flex-wrap items-center justify-center gap-2">
        <a href="/about" className="text-primary hover:underline">{t("legalFooter.about")}</a>
        <span aria-hidden="true">·</span>
        <a href="/terms" className="text-primary hover:underline">{t("settings.terms")}</a>
        <span aria-hidden="true">·</span>
        <a href="/privacy" className="text-primary hover:underline">{t("settings.privacy")}</a>
        <span aria-hidden="true">·</span>
        <a href="/riscos" className="text-primary hover:underline">{t("settings.risks")}</a>
      </nav>
    </footer>
  );
};

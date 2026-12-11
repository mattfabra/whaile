import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";

/** Footer legal blurb under the Home portfolio list. */
export function HomeLegalDisclosure() {
  const { t } = useLanguage();
  return (
    <section
      aria-label={t("home.legalAria")}
      className="mt-8 space-y-2 border-t border-border/60 pb-4 pt-6 text-[11px] leading-relaxed text-muted-foreground"
    >
      <p>{t("home.legalBody")}</p>
      <p className="flex flex-wrap gap-x-3 gap-y-1">
        <Link to="/terms" className="underline underline-offset-2 hover:text-foreground">
          {t("home.legalTerms")}
        </Link>
        <Link to="/riscos" className="underline underline-offset-2 hover:text-foreground">
          {t("home.legalRisk")}
        </Link>
        <Link to="/privacy" className="underline underline-offset-2 hover:text-foreground">
          {t("home.legalPrivacy")}
        </Link>
      </p>
    </section>
  );
}

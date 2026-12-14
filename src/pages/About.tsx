import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, TrendingUp, Coins, Landmark, Sparkles, MessageCircle, ShieldCheck } from 'lucide-react';
import { GlassBackButton } from '@/components/ui/glass-back-button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LegalFooter } from '@/components/legal/LegalFooter';
import { useLanguage } from '@/contexts/LanguageContext';

const Feature: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <div className="flex gap-3 p-4 rounded-lg border border-border bg-muted/30">
    <div className="text-primary shrink-0 mt-0.5">{icon}</div>
    <div className="space-y-1">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground leading-relaxed">{children}</p>
    </div>
  </div>
);

const About: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <GlassBackButton onClick={() => navigate(-1)} />
        <h1 className="text-lg font-semibold text-foreground">{t("about.title")}</h1>
      </div>

      <div className="container mx-auto py-6 px-4 max-w-3xl space-y-6 lg:max-w-5xl lg:px-6 lg:py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{t("about.title")}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {t("about.tagline")}
            </p>
          </CardHeader>
          <CardContent className="space-y-6 text-sm text-muted-foreground leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground">{t("about.missionTitle")}</h2>
              <p>
                {t("about.missionBody")}
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground">{t("about.whatTitle")}</h2>
              <p>
                {t("about.whatBody")}
              </p>
            </section>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("about.canDoTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Feature icon={<Wallet className="h-5 w-5" />} title={t("about.featWalletTitle")}>
              {t("about.featWalletBody")}
            </Feature>
            <Feature icon={<Coins className="h-5 w-5" />} title={t("about.featBuyTitle")}>
              {t("about.featBuyBody")}
            </Feature>
            <Feature icon={<TrendingUp className="h-5 w-5" />} title={t("about.featStakingTitle")}>
              {t("about.featStakingBody")}
            </Feature>
            <Feature icon={<Sparkles className="h-5 w-5" />} title={t("about.featLiquidityTitle")}>
              {t("about.featLiquidityBody")}
            </Feature>
            <Feature icon={<Landmark className="h-5 w-5" />} title={t("about.featLendingTitle")}>
              {t("about.featLendingBody")}
            </Feature>
            <Feature icon={<ShieldCheck className="h-5 w-5" />} title={t("about.featRwaTitle")}>
              {t("about.featRwaBody")}
            </Feature>
            <Feature icon={<MessageCircle className="h-5 w-5" />} title={t("about.featAiTitle")}>
              {t("about.featAiBody")}
            </Feature>
            <Feature icon={<Coins className="h-5 w-5" />} title={t("about.featPixTitle")}>
              {t("about.featPixBody")}
            </Feature>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("about.revenueTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            <p>
              {t("about.revenueBody")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("about.transparencyTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-4 leading-relaxed">
            <p>
              {t("about.transparencyBody")}
            </p>
            <p>
              {t("about.readAlso")}{" "}
              <a href="/terms" className="text-primary hover:underline">{t("settings.terms")}</a>
              {" · "}
              <a href="/privacy" className="text-primary hover:underline">{t("settings.privacy")}</a>
              {" · "}
              <a href="/riscos" className="text-primary hover:underline">{t("settings.risks")}</a>.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">{t("about.whoTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-4 leading-relaxed">
            <p>
              {t("about.whoCompany")}
            </p>
            <p>
              {t("about.contact")}{" "}
              <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">matfabra@whaile.com.br</a>
            </p>
            <p>
              {t("about.trademarks")}
            </p>
            <p className="text-xs">{t("about.updated")}</p>
          </CardContent>
        </Card>
        <LegalFooter />
      </div>
    </div>
  );
};

export default About;

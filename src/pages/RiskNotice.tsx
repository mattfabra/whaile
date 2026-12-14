import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LegalFooter } from '@/components/legal/LegalFooter';
import { useLanguage } from '@/contexts/LanguageContext';

const RiskNotice: React.FC = () => {
  const navigate = useNavigate();
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">{t("riskNotice.title")}</h1>
      </div>

      <div className="container mx-auto py-6 px-4 max-w-3xl lg:max-w-5xl lg:px-6 lg:py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{t("riskNotice.title")}</CardTitle>
            <p className="text-xs text-muted-foreground">{t("riskNotice.updated")}</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-sm text-muted-foreground space-y-4 leading-relaxed">
              <p>{t("riskNotice.intro")}</p>
              <ul className="list-disc pl-5 space-y-2">
                <li><strong>{t("riskNotice.volatilityLabel")}</strong> {t("riskNotice.volatilityBody")}</li>
                <li><strong>{t("riskNotice.noGuaranteeLabel")}</strong> {t("riskNotice.noGuaranteeBody")}</li>
                <li><strong>{t("riskNotice.irreversibleLabel")}</strong> {t("riskNotice.irreversibleBody")}</li>
                <li><strong>{t("riskNotice.contractsLabel")}</strong> {t("riskNotice.contractsBody")}</li>
                <li><strong>{t("riskNotice.lendingLabel")}</strong> {t("riskNotice.lendingBody")}</li>
                <li><strong>{t("riskNotice.liquidityLabel")}</strong> {t("riskNotice.liquidityBody")}</li>
                <li><strong>{t("riskNotice.stakingLabel")}</strong> {t("riskNotice.stakingBody")}</li>
                <li><strong>{t("riskNotice.stableLabel")}</strong> {t("riskNotice.stableBody")}</li>
                <li>
                  <strong>{t("riskNotice.xstocksLabel")}</strong> {t("riskNotice.xstocksBody")}
                  <ul className="list-disc pl-5 mt-2 space-y-2">
                    <li>{t("riskNotice.xstocksVote")}</li>
                    <li>{t("riskNotice.xstocksDiv")}</li>
                    <li>{t("riskNotice.xstocksPrice")}</li>
                    <li>{t("riskNotice.xstocksJuris")}</li>
                  </ul>
                </li>
                <li><strong>{t("riskNotice.aiLabel")}</strong> {t("riskNotice.aiBody")}</li>
                <li><strong>{t("riskNotice.scamsLabel")}</strong> {t("riskNotice.scamsBody")}</li>
                <li><strong>{t("riskNotice.regLabel")}</strong> {t("riskNotice.regBody")}</li>
                <li><strong>{t("riskNotice.taxLabel")}</strong> {t("riskNotice.taxBody")}</li>
              </ul>
              <p>
                {t("riskNotice.questions")}{" "}
                <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">matfabra@whaile.com.br</a>
              </p>
            </div>
          </CardContent>
        </Card>
        <LegalFooter />
      </div>
    </div>
  );
};

export default RiskNotice;

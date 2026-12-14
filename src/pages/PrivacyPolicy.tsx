import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LegalFooter } from '@/components/legal/LegalFooter';
import { useLanguage } from '@/contexts/LanguageContext';
import { privacyContent } from '@/lib/i18n/legal/privacyContent';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="text-xl font-semibold text-foreground">{title}</h2>
    <div className="text-sm text-muted-foreground space-y-2 leading-relaxed">{children}</div>
  </section>
);

const PrivacyPolicy: React.FC = () => {
  const navigate = useNavigate();
  const { locale } = useLanguage();
  const content = privacyContent[locale] ?? privacyContent.pt;

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">{content.navTitle}</h1>
      </div>

      <div className="container mx-auto py-6 px-4 max-w-3xl lg:max-w-5xl lg:px-6 lg:py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{content.cardTitle}</CardTitle>
            <p className="text-xs text-muted-foreground">{content.updated}</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {content.sections.map((section) => (
              <Section key={section.title} title={section.title}>
                {section.content}
              </Section>
            ))}
          </CardContent>
        </Card>
        <LegalFooter />
      </div>
    </div>
  );
};

export default PrivacyPolicy;

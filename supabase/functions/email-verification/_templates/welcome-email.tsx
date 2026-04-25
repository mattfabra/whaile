import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Hr,
  Link,
  Preview,
  Section,
  Text,
} from 'https://esm.sh/@react-email/components@0.0.22?target=deno';
import * as React from 'https://esm.sh/react@18.3.1?target=deno';

interface WelcomeEmailProps {
  userName?: string;
  dashboardUrl: string;
}

export const WelcomeEmail = ({
  userName = 'Usuário',
  dashboardUrl,
}: WelcomeEmailProps) => (
  <Html>
    <Head />
    <Preview>Sua conta foi verificada! Comece a negociar agora.</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={logoSection}>
          <Heading style={h1}>🐋 WhAiLe DEX</Heading>
        </Section>
        
        <Heading style={h2}>Email Verificado! 🎉</Heading>
        
        <Text style={text}>
          Olá {userName},
        </Text>
        
        <Text style={text}>
          Sua conta foi verificada com sucesso! Agora você tem acesso completo 
          a todos os recursos do WhAiLe DEX.
        </Text>
        
        <Section style={featuresSection}>
          <Text style={featuresTitle}>O que você pode fazer agora:</Text>
          
          <Text style={featureItem}>
            ✅ <strong>Negociar</strong> - Compre e venda criptomoedas instantaneamente
          </Text>
          
          <Text style={featureItem}>
            ✅ <strong>Staking</strong> - Ganhe recompensas bloqueando seus ativos
          </Text>
          
          <Text style={featureItem}>
            ✅ <strong>Lending</strong> - Empreste seus ativos e ganhe juros
          </Text>
          
          <Text style={featureItem}>
            ✅ <strong>Seguro DeFi</strong> - Proteja seus investimentos
          </Text>
          
          <Text style={featureItem}>
            ✅ <strong>Alfred AI</strong> - Assistente IA para suas operações
          </Text>
        </Section>
        
        <Section style={buttonContainer}>
          <Button style={button} href={dashboardUrl}>
            Acessar Dashboard
          </Button>
        </Section>
        
        <Hr style={hr} />
        
        <Section style={tipsSection}>
          <Text style={tipsTitle}>💡 Dicas de Segurança:</Text>
          
          <Text style={tipItem}>
            • Ative a autenticação de dois fatores (2FA) em Perfil → Segurança
          </Text>
          
          <Text style={tipItem}>
            • Nunca compartilhe suas senhas ou chaves privadas
          </Text>
          
          <Text style={tipItem}>
            • Use senhas fortes e únicas para sua conta
          </Text>
          
          <Text style={tipItem}>
            • Guarde seus códigos de backup em local seguro
          </Text>
        </Section>
        
        <Text style={textSmall}>
          Precisa de ajuda? Visite nossa central de ajuda ou entre em contato 
          com nosso suporte.
        </Text>
        
        <Section style={footer}>
          <Text style={footerText}>
            © 2025 WhAiLe DEX. Todos os direitos reservados.
          </Text>
          <Text style={footerText}>
            <Link href={dashboardUrl} style={footerLink}>Dashboard</Link>
            {' • '}
            <Link href="#" style={footerLink}>Suporte</Link>
            {' • '}
            <Link href="#" style={footerLink}>Termos</Link>
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

export default WelcomeEmail;

const main = {
  backgroundColor: '#f6f9fc',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
};

const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '20px 0 48px',
  marginBottom: '64px',
};

const logoSection = {
  padding: '32px 20px',
  textAlign: 'center' as const,
};

const h1 = {
  color: '#1a1a1a',
  fontSize: '32px',
  fontWeight: 'bold',
  margin: '0',
  padding: '0',
};

const h2 = {
  color: '#1a1a1a',
  fontSize: '24px',
  fontWeight: '600',
  lineHeight: '1.3',
  margin: '0 0 24px',
  padding: '0 20px',
};

const text = {
  color: '#484848',
  fontSize: '16px',
  lineHeight: '26px',
  padding: '0 20px',
  margin: '0 0 16px',
};

const textSmall = {
  color: '#666666',
  fontSize: '14px',
  lineHeight: '22px',
  padding: '0 20px',
  margin: '24px 0 0',
};

const featuresSection = {
  padding: '24px 20px',
  backgroundColor: '#f8f9fa',
  borderRadius: '8px',
  margin: '0 20px 24px',
};

const featuresTitle = {
  color: '#1a1a1a',
  fontSize: '18px',
  fontWeight: '600',
  margin: '0 0 16px',
};

const featureItem = {
  color: '#484848',
  fontSize: '15px',
  lineHeight: '24px',
  margin: '8px 0',
};

const tipsSection = {
  padding: '20px',
};

const tipsTitle = {
  color: '#1a1a1a',
  fontSize: '16px',
  fontWeight: '600',
  margin: '0 0 12px',
};

const tipItem = {
  color: '#484848',
  fontSize: '14px',
  lineHeight: '22px',
  margin: '6px 0',
};

const buttonContainer = {
  padding: '27px 20px 27px',
};

const button = {
  backgroundColor: '#5469d4',
  borderRadius: '8px',
  color: '#fff',
  fontSize: '16px',
  fontWeight: '600',
  textDecoration: 'none',
  textAlign: 'center' as const,
  display: 'block',
  width: '100%',
  padding: '14px 20px',
};

const hr = {
  borderColor: '#e6ebf1',
  margin: '32px 20px',
};

const footer = {
  borderTop: '1px solid #e6ebf1',
  marginTop: '32px',
  padding: '20px',
};

const footerText = {
  color: '#8898aa',
  fontSize: '12px',
  lineHeight: '20px',
  margin: '4px 0',
  textAlign: 'center' as const,
};

const footerLink = {
  color: '#5469d4',
  textDecoration: 'none',
};

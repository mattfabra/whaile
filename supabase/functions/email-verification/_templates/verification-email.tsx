import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from 'https://esm.sh/@react-email/components@0.0.22?target=deno';
import * as React from 'https://esm.sh/react@18.3.1?target=deno';

interface VerificationEmailProps {
  verificationUrl: string;
  userName?: string;
}

export const VerificationEmail = ({
  verificationUrl,
  userName = 'Usuário',
}: VerificationEmailProps) => (
  <Html>
    <Head />
    <Preview>Confirme seu email para acessar o WhAiLe DEX</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={logoSection}>
          <Heading style={h1}>🐳 WhAiLe DEX</Heading>
        </Section>
        
        <Heading style={h2}>Bem-vindo ao WhAiLe DEX!</Heading>
        
        <Text style={text}>
          Olá {userName},
        </Text>
        
        <Text style={text}>
          Obrigado por criar sua conta no WhAiLe DEX, sua plataforma de negociação 
          descentralizada com IA integrada.
        </Text>
        
        <Text style={text}>
          Para começar a usar todos os recursos da plataforma, por favor confirme 
          seu endereço de email clicando no botão abaixo:
        </Text>
        
        <Section style={buttonContainer}>
          <Button style={button} href={verificationUrl}>
            Verificar Email
          </Button>
        </Section>
        
        <Text style={text}>
          Ou copie e cole este link no seu navegador:
        </Text>
        
        <Link href={verificationUrl} style={link}>
          {verificationUrl}
        </Link>
        
        <Text style={textSmall}>
          Este link é válido por 24 horas. Se você não solicitou esta verificação, 
          pode ignorar este email com segurança.
        </Text>
        
        <Section style={footer}>
          <Text style={footerText}>
            © 2025 WhAiLe DEX. Todos os direitos reservados.
          </Text>
          <Text style={footerText}>
            Negociação descentralizada com inteligência artificial
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
);

export default VerificationEmail;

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

const link = {
  color: '#5469d4',
  fontSize: '14px',
  textDecoration: 'underline',
  wordBreak: 'break-all' as const,
  padding: '0 20px',
  display: 'block',
  margin: '0 0 16px',
};

const footer = {
  borderTop: '1px solid #e6ebf1',
  marginTop: '32px',
  padding: '20px',
};

const footerText = {
  color: '#8898aa',
  fontSize: '12px',
  lineHeight: '16px',
  margin: '4px 0',
  textAlign: 'center' as const,
};

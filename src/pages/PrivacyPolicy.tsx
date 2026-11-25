import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LegalFooter } from '@/components/legal/LegalFooter';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="text-xl font-semibold text-foreground">{title}</h2>
    <div className="text-sm text-muted-foreground space-y-2 leading-relaxed">{children}</div>
  </section>
);

const PrivacyPolicy: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">Política de Privacidade</h1>
      </div>

      <div className="container mx-auto py-6 px-4 max-w-3xl lg:max-w-5xl lg:px-6 lg:py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Política de Privacidade</CardTitle>
            <p className="text-xs text-muted-foreground">
              Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Última atualização: 25 de novembro de 2026.
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <Section title="1. Quem somos">
              <p>
                A controladora dos dados pessoais tratados na whaile é WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA, CNPJ 69.329.533/0001-18, com sede em Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150. O encarregado de dados pode ser contatado pelo e-mail <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">matfabra@whaile.com.br</a>.
              </p>
              <p>
                A whaile não custodia fundos e não tem acesso às suas chaves privadas. As carteiras integradas usam a infraestrutura da Privy, com MPC e TEE, para que só você autorize transações ou exporte as suas credenciais.
              </p>
            </Section>

            <Section title="2. Dados que coletamos">
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Cadastro:</strong> e-mail e/ou identificador de login social (Google, Apple), nome de exibição e avatar.</li>
                <li><strong>Carteira:</strong> endereço público Solana da carteira whaile ou da carteira externa conectada. Nunca coletamos chave privada, seed phrase ou senha.</li>
                <li><strong>WhatsApp (opcional):</strong> o número que você informar.</li>
                <li><strong>Preferências:</strong> alertas, notificações, idioma, tema e configurações da whaile IA.</li>
                <li><strong>Operações:</strong> histórico de swaps, depósitos de lending, staking, liquidez e RWA feitos pela plataforma (esses dados também são públicos na blockchain).</li>
                <li><strong>Conversas com a whaile IA:</strong> as últimas mensagens, guardadas para manter o contexto.</li>
                <li><strong>Dados técnicos:</strong> logs de acesso, endereço IP, dispositivo e navegador, usados para segurança e diagnóstico.</li>
              </ul>
              <p>Não envie à whaile IA seed phrase, senhas, documentos ou dados sensíveis.</p>
              <p>
                A whaile não coleta documentos de identidade. Quando disponíveis, Pix e cartão terão a verificação cadastral (KYC) feita pela instituição parceira, segundo a política de privacidade dela.
              </p>
            </Section>

            <Section title="3. Para que usamos">
              <ul className="list-disc pl-5 space-y-1">
                <li>Autenticar você e proteger a sua conta.</li>
                <li>Mostrar portfólio, posições e histórico.</li>
                <li>Permitir que a whaile IA responda com contexto e prepare operações, que só são executadas com a sua confirmação.</li>
                <li>Enviar notificações e relatórios pelo WhatsApp, se você ativar.</li>
                <li>Prevenir fraude e abuso.</li>
                <li>Cumprir obrigações legais.</li>
              </ul>
            </Section>

            <Section title="4. Bases legais">
              <p>
                Tratamos dados com base na execução de contrato (Termos de Uso), no consentimento (WhatsApp e notificações opcionais), no legítimo interesse (segurança e prevenção à fraude) e no cumprimento de obrigação legal.
              </p>
            </Section>

            <Section title="5. Com quem compartilhamos">
              <p>Compartilhamos só o necessário com:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Supabase:</strong> banco de dados, autenticação e backend.</li>
                <li><strong>Privy:</strong> carteira MPC/TEE e login social.</li>
                <li><strong>Helius:</strong> acesso RPC à Solana.</li>
                <li><strong>Jupiter:</strong> roteamento de swaps e lending.</li>
                <li><strong>Meteora, Kamino, Jito, BlazeStake, Ondo Finance, Maple, Paxos e Backed:</strong> protocolos usados nas operações (recebem dados on-chain, como o endereço da carteira).</li>
                <li><strong>Z-API:</strong> envio e recebimento de mensagens no WhatsApp.</li>
                <li><strong>Lovable AI Gateway e provedores de IA:</strong> processamento das mensagens da whaile IA.</li>
                <li><strong>Lovable:</strong> hospedagem e estatísticas de visitas.</li>
                <li><strong>AwesomeAPI e CoinGecko:</strong> cotações.</li>
                <li><strong>Instituições parceiras de Pix e cartão (como MoonPay),</strong> quando disponíveis.</li>
              </ul>
              <p>Não vendemos os seus dados pessoais.</p>
            </Section>

            <Section title="6. Transferência internacional">
              <p>
                Alguns desses provedores ficam fora do Brasil. Nesses casos, a transferência segue o art. 33 da LGPD e é feita só na medida necessária para prestar o serviço.
              </p>
            </Section>

            <Section title="7. Dados on-chain">
              <p>
                Toda transação fica registrada publicamente na blockchain Solana e pode ser consultada por qualquer pessoa pelo endereço da carteira. Esses registros não podem ser alterados nem apagados pela whaile.
              </p>
            </Section>

            <Section title="8. Retenção">
              <p>
                Guardamos os dados enquanto a sua conta estiver ativa e pelo prazo exigido por lei. Você pode pedir a exclusão a qualquer momento, exceto dos dados que a lei manda guardar e dos registros on-chain.
              </p>
            </Section>

            <Section title="9. Seus direitos">
              <p>Você pode pedir:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>confirmação e acesso aos dados;</li>
                <li>correção;</li>
                <li>anonimização, bloqueio ou eliminação;</li>
                <li>portabilidade;</li>
                <li>informação sobre compartilhamento;</li>
                <li>revogação do consentimento (por exemplo, desconectando o WhatsApp em Configurações).</li>
              </ul>
              <p>
                Envie o pedido para <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">matfabra@whaile.com.br</a>. Responderemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
              </p>
            </Section>

            <Section title="10. Segurança">
              <p>
                Usamos criptografia em trânsito (HTTPS), controle de acesso restrito no banco de dados (Row Level Security), login social e MPC para proteger as chaves da carteira. Nenhum sistema é 100% seguro. Proteja o seu e-mail, o seu dispositivo e as suas credenciais.
              </p>
            </Section>

            <Section title="11. Cookies e estatísticas">
              <p>
                Usamos armazenamento local (localStorage) para tema, sessão e cache. Não usamos cookies de publicidade de terceiros.
              </p>
              <p>
                A Lovable, que hospeda o site, mede visitas sem cookies, sem guardar nada no seu dispositivo, sem manter endereço IP e sem identificar visitantes. São registrados:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>páginas visitadas e origem da visita;</li>
                <li>país, navegador, sistema e tipo de dispositivo;</li>
                <li>tempo de permanência e velocidade de carregamento;</li>
                <li>erros e cliques.</li>
              </ul>
              <p>
                Os cliques são registrados para todos os visitantes. As páginas visitadas, o tempo de permanência, a velocidade de carregamento e os erros também são registrados para todos os visitantes, sem cookies e sem identificar ninguém.
              </p>
              <p>
                Os dados detalhados ficam guardados por 90 dias e os resumos diários por um ano. A Lovable coleta esses dados para nós. A <a href="https://lovable.dev/privacy" className="text-primary hover:underline">política de privacidade da Lovable</a> explica como ela trata esses dados.
              </p>
            </Section>

            <Section title="12. Menores de idade">
              <p>A whaile não é destinada a menores de 18 anos e não trata dados deles de propósito.</p>
            </Section>

            <Section title="13. Alterações">
              <p>Podemos atualizar esta Política e avisaremos as mudanças relevantes na plataforma.</p>
            </Section>
          </CardContent>
        </Card>
        <LegalFooter />
      </div>
    </div>
  );
};

export default PrivacyPolicy;

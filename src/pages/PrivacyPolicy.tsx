import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LegalEmails } from '@/components/legal/LegalEmails';
import { LEGAL_LAST_UPDATED } from '@/config/legal';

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
              Em conformidade com a LGPD (Lei nº 13.709/2018). {LEGAL_LAST_UPDATED}
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <Section title="1. Quem somos">
              <p>
                A whaile é uma interface de software para protocolos descentralizados na blockchain Solana e é a controladora
                dos dados pessoais tratados nesta plataforma. Suporte e encarregado de privacidade: <LegalEmails />.
              </p>
              <p>
                A whaile não realiza custódia de fundos e não tem acesso às chaves privadas dos usuários. As carteiras
                integradas utilizam a infraestrutura da Privy com computação multipartidária (MPC) e ambientes de execução
                segura (TEE), assegurando que apenas você autoriza transações ou exporta suas credenciais.
              </p>
            </Section>

            <Section title="2. Dados que coletamos">
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Cadastro:</strong> e-mail e/ou identificador de login social (Google, Apple), nome de exibição e avatar escolhido.</li>
                <li><strong>Carteira:</strong> endereço público Solana da Whaile Wallet (Privy MPC) ou da carteira externa conectada. <strong>Nunca coletamos chave privada, seed phrase ou senha da carteira.</strong></li>
                <li><strong>WhatsApp (opcional):</strong> número informado por você para receber notificações e usar a Whaile.</li>
                <li><strong>Preferências:</strong> alertas, notificações, idioma, tema, configurações da Whaile.</li>
                <li><strong>Operações:</strong> histórico de swaps, empréstimos, staking, liquidez e RWAs realizados pela plataforma (dados também públicos na blockchain).</li>
                <li><strong>Conversas com a Whaile:</strong> últimas mensagens armazenadas para manter contexto (limite de histórico curto).</li>
                <li><strong>Técnicos:</strong> logs de acesso, endereço IP, tipo de dispositivo e navegador, para segurança e diagnóstico.</li>
              </ul>
            </Section>

            <Section title="3. Como usamos seus dados">
              <ul className="list-disc pl-5 space-y-1">
                <li>Autenticar você e proteger sua conta.</li>
                <li>Exibir seu portfólio, posições ativas e histórico.</li>
                <li>Permitir que a Whaile contextualize respostas e execute operações mediante sua confirmação.</li>
                <li>Enviar notificações e relatórios via WhatsApp (quando ativado).</li>
                <li>Prevenir fraude, abuso e uso indevido da plataforma.</li>
                <li>Cumprir obrigações legais e regulatórias.</li>
              </ul>
            </Section>

            <Section title="4. Bases legais (LGPD)">
              <p>
                Tratamos dados com base em: execução de contrato (Termos de Uso), consentimento (WhatsApp e notificações
                opcionais), legítimo interesse (segurança e prevenção à fraude) e cumprimento de obrigação legal.
              </p>
            </Section>

            <Section title="5. Compartilhamento com terceiros">
              <p>Para funcionar, a Whaile utiliza provedores especializados. Ao usar a plataforma você reconhece o compartilhamento estritamente necessário com:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Supabase</strong>, banco de dados, autenticação e backend.</li>
                <li><strong>Privy</strong>, carteira com MPC/TEE e autenticação social.</li>
                <li><strong>Helius</strong>, RPC de acesso à blockchain Solana.</li>
                <li><strong>Jupiter Aggregator</strong>, roteamento de swaps.</li>
                <li><strong>Meteora, Kamino, Jito, BlazeStake, Ondo Finance, Paxos, Backed Finance</strong>, protocolos DeFi/RWA utilizados nas operações.</li>
                <li><strong>Instituição parceira de Pix</strong>, conversões entre reais e ativos na Solana, responsável pela liquidação e pela verificação cadastral (KYC/AML). Cartão via MoonPay.</li>
                <li><strong>Lovable</strong>, estatísticas de visitas do site (detalhadas abaixo).</li>
                <li><strong>Z-API</strong>, envio e recebimento de mensagens no WhatsApp.</li>
                <li><strong>Lovable AI Gateway</strong> e provedores de IA, processamento das mensagens da Whaile.</li>
                <li><strong>AwesomeAPI / CoinGecko</strong>, cotações de câmbio e preços.</li>
              </ul>
              <p>Não vendemos seus dados pessoais.</p>
            </Section>

            <Section title="6. Dados on-chain">
              <p>
                Toda transação executada é registrada publicamente na blockchain Solana e pode ser consultada por qualquer
                pessoa por meio do endereço da sua carteira. Isso é característico da tecnologia e está fora do controle da Whaile.
              </p>
            </Section>

            <Section title="7. Retenção">
              <p>
                Mantemos seus dados enquanto sua conta estiver ativa e pelo prazo necessário para cumprir obrigações legais.
                Você pode solicitar a exclusão a qualquer momento, ressalvados os dados que a lei nos obriga a preservar
                e os registros públicos on-chain, que não podem ser apagados.
              </p>
            </Section>

            <Section title="8. Seus direitos (LGPD)">
              <p>Você pode, a qualquer momento, solicitar:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Confirmação da existência de tratamento e acesso aos dados.</li>
                <li>Correção de dados incompletos, inexatos ou desatualizados.</li>
                <li>Anonimização, bloqueio ou eliminação de dados desnecessários.</li>
                <li>Portabilidade dos dados.</li>
                <li>Revogação do consentimento (por ex., desconectar WhatsApp em Configurações).</li>
              </ul>
              <p>Envie sua solicitação para <LegalEmails />.</p>
            </Section>

            <Section title="9. Segurança">
              <p>
                Aplicamos criptografia em trânsito (HTTPS), políticas de acesso restrito (Row Level Security no banco),
                autenticação social e MPC para custódia. Nenhum sistema é 100% seguro, então também recomendamos que você
                proteja seu e-mail, dispositivo e credenciais de acesso.
              </p>
            </Section>

            <Section title="10. Cookies">
              <p>
                Usamos armazenamento local (localStorage) para preferências de tema, sessão e cache. Não utilizamos cookies
                de rastreamento publicitário de terceiros.
              </p>
            </Section>

            <Section title="10.1 Estatísticas de visitas">
              <p>
                A Lovable, plataforma que hospeda o site, mede as visitas sem usar cookies, sem guardar nada no seu
                dispositivo, sem manter endereços IP e sem identificar visitantes. Lovable collects this data for us.
                {' '}<a href="https://lovable.dev/privacy" className="text-primary hover:underline">Lovable's privacy policy</a> explains how it handles it.
              </p>
              <p>
                São registradas as páginas visitadas, de onde você veio, país, navegador, sistema operacional e tipo de
                dispositivo, tempo de permanência, velocidade de carregamento, erros e cliques em botões e links. Esses
                dados são registrados para todos os visitantes. Dados detalhados ficam guardados por 90 dias e resumos
                diários por um ano.
              </p>
            </Section>

            <Section title="11. Alterações">
              <p>
                Podemos atualizar esta política. Alterações relevantes serão comunicadas na plataforma. O uso continuado
                após a atualização implica ciência das mudanças.
              </p>
            </Section>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PrivacyPolicy;

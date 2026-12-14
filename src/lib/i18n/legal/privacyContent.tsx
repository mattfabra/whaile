import type { ReactNode } from "react";
import type { AppLocale } from "../locale";

export type LegalSection = {
  title: string;
  content: ReactNode;
};

export type PrivacyContent = {
  navTitle: string;
  cardTitle: string;
  updated: string;
  sections: LegalSection[];
};

const linkClass = "text-primary hover:underline";

const pt: PrivacyContent = {
  navTitle: "Política de Privacidade",
  cardTitle: "Política de Privacidade",
  updated:
    "Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018). Última atualização: 25 de novembro de 2026.",
  sections: [
    {
      title: "1. Quem somos",
      content: (
        <>
          <p>
            A controladora dos dados pessoais tratados na whaile é WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA, CNPJ 69.329.533/0001-18, com sede em Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150. O encarregado de dados pode ser contatado pelo e-mail{" "}
            <a href="mailto:matfabra@whaile.com.br" className={linkClass}>
              matfabra@whaile.com.br
            </a>
            .
          </p>
          <p>
            A whaile não custodia fundos e não tem acesso às suas chaves privadas. As carteiras integradas usam a infraestrutura da Privy, com MPC e TEE, para que só você autorize transações ou exporte as suas credenciais.
          </p>
        </>
      ),
    },
    {
      title: "2. Dados que coletamos",
      content: (
        <>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Cadastro:</strong> e-mail e/ou identificador de login social (Google, Apple), nome de exibição e avatar.
            </li>
            <li>
              <strong>Carteira:</strong> endereço público Solana da carteira whaile ou da carteira externa conectada. Nunca coletamos chave privada, seed phrase ou senha.
            </li>
            <li>
              <strong>WhatsApp (opcional):</strong> o número que você informar.
            </li>
            <li>
              <strong>Preferências:</strong> alertas, notificações, idioma, tema e configurações da whaile IA.
            </li>
            <li>
              <strong>Operações:</strong> histórico de swaps, depósitos de lending, staking, liquidez e RWA feitos pela plataforma (esses dados também são públicos na blockchain).
            </li>
            <li>
              <strong>Conversas com a whaile IA:</strong> as últimas mensagens, guardadas para manter o contexto.
            </li>
            <li>
              <strong>Dados técnicos:</strong> logs de acesso, endereço IP, dispositivo e navegador, usados para segurança e diagnóstico.
            </li>
          </ul>
          <p>Não envie à whaile IA seed phrase, senhas, documentos ou dados sensíveis.</p>
          <p>
            A whaile não coleta documentos de identidade. Quando disponíveis, Pix e cartão terão a verificação cadastral (KYC) feita pela instituição parceira, segundo a política de privacidade dela.
          </p>
        </>
      ),
    },
    {
      title: "3. Para que usamos",
      content: (
        <ul className="list-disc pl-5 space-y-1">
          <li>Autenticar você e proteger a sua conta.</li>
          <li>Mostrar portfólio, posições e histórico.</li>
          <li>Permitir que a whaile IA responda com contexto e prepare operações, que só são executadas com a sua confirmação.</li>
          <li>Enviar notificações e relatórios pelo WhatsApp, se você ativar.</li>
          <li>Prevenir fraude e abuso.</li>
          <li>Cumprir obrigações legais.</li>
        </ul>
      ),
    },
    {
      title: "4. Bases legais",
      content: (
        <p>
          Tratamos dados com base na execução de contrato (Termos de Uso), no consentimento (WhatsApp e notificações opcionais), no legítimo interesse (segurança e prevenção à fraude) e no cumprimento de obrigação legal.
        </p>
      ),
    },
    {
      title: "5. Com quem compartilhamos",
      content: (
        <>
          <p>Compartilhamos só o necessário com:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Supabase:</strong> banco de dados, autenticação e backend.
            </li>
            <li>
              <strong>Privy:</strong> carteira MPC/TEE e login social.
            </li>
            <li>
              <strong>Helius:</strong> acesso RPC à Solana.
            </li>
            <li>
              <strong>Jupiter:</strong> roteamento de swaps e lending.
            </li>
            <li>
              <strong>Meteora, Kamino, Jito, BlazeStake, Ondo Finance, Maple, Paxos e Backed:</strong> protocolos usados nas operações (recebem dados on-chain, como o endereço da carteira).
            </li>
            <li>
              <strong>Z-API:</strong> envio e recebimento de mensagens no WhatsApp.
            </li>
            <li>
              <strong>Lovable AI Gateway e provedores de IA:</strong> processamento das mensagens da whaile IA.
            </li>
            <li>
              <strong>Lovable:</strong> hospedagem e estatísticas de visitas.
            </li>
            <li>
              <strong>AwesomeAPI e CoinGecko:</strong> cotações.
            </li>
            <li>
              <strong>Instituições parceiras de Pix e cartão (como MoonPay),</strong> quando disponíveis.
            </li>
          </ul>
          <p>Não vendemos os seus dados pessoais.</p>
        </>
      ),
    },
    {
      title: "6. Transferência internacional",
      content: (
        <p>
          Alguns desses provedores ficam fora do Brasil. Nesses casos, a transferência segue o art. 33 da LGPD e é feita só na medida necessária para prestar o serviço.
        </p>
      ),
    },
    {
      title: "7. Dados on-chain",
      content: (
        <p>
          Toda transação fica registrada publicamente na blockchain Solana e pode ser consultada por qualquer pessoa pelo endereço da carteira. Esses registros não podem ser alterados nem apagados pela whaile.
        </p>
      ),
    },
    {
      title: "8. Retenção",
      content: (
        <p>
          Guardamos os dados enquanto a sua conta estiver ativa e pelo prazo exigido por lei. Você pode pedir a exclusão a qualquer momento, exceto dos dados que a lei manda guardar e dos registros on-chain.
        </p>
      ),
    },
    {
      title: "9. Seus direitos",
      content: (
        <>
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
            Envie o pedido para{" "}
            <a href="mailto:matfabra@whaile.com.br" className={linkClass}>
              matfabra@whaile.com.br
            </a>
            . Responderemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
          </p>
        </>
      ),
    },
    {
      title: "10. Segurança",
      content: (
        <p>
          Usamos criptografia em trânsito (HTTPS), controle de acesso restrito no banco de dados (Row Level Security), login social e MPC para proteger as chaves da carteira. Nenhum sistema é 100% seguro. Proteja o seu e-mail, o seu dispositivo e as suas credenciais.
        </p>
      ),
    },
    {
      title: "11. Cookies e estatísticas",
      content: (
        <>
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
            Os dados detalhados ficam guardados por 90 dias e os resumos diários por um ano. A Lovable coleta esses dados para nós. A{" "}
            <a href="https://lovable.dev/privacy" className={linkClass}>
              política de privacidade da Lovable
            </a>{" "}
            explica como ela trata esses dados.
          </p>
        </>
      ),
    },
    {
      title: "12. Menores de idade",
      content: <p>A whaile não é destinada a menores de 18 anos e não trata dados deles de propósito.</p>,
    },
    {
      title: "13. Alterações",
      content: <p>Podemos atualizar esta Política e avisaremos as mudanças relevantes na plataforma.</p>,
    },
  ],
};

const en: PrivacyContent = {
  navTitle: "Privacy Policy",
  cardTitle: "Privacy Policy",
  updated:
    "In accordance with Brazil’s General Data Protection Law (Law No. 13.709/2018). Last updated: November 25, 2026.",
  sections: [
    {
      title: "1. Who we are",
      content: (
        <>
          <p>
            The controller of personal data processed on whaile is WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA, CNPJ 69.329.533/0001-18, with registered office at Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150. The data protection officer can be reached at{" "}
            <a href="mailto:matfabra@whaile.com.br" className={linkClass}>
              matfabra@whaile.com.br
            </a>
            .
          </p>
          <p>
            whaile does not custody funds and has no access to your private keys. Integrated wallets use Privy’s infrastructure, with MPC and TEE, so only you authorize transactions or export your credentials.
          </p>
        </>
      ),
    },
    {
      title: "2. Data we collect",
      content: (
        <>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Account:</strong> email and/or social login identifier (Google, Apple), display name, and avatar.
            </li>
            <li>
              <strong>Wallet:</strong> public Solana address of the whaile wallet or connected external wallet. We never collect private keys, seed phrases, or passwords.
            </li>
            <li>
              <strong>WhatsApp (optional):</strong> the number you provide.
            </li>
            <li>
              <strong>Preferences:</strong> alerts, notifications, language, theme, and whaile AI settings.
            </li>
            <li>
              <strong>Operations:</strong> history of swaps, lending deposits, staking, liquidity, and RWA done through the platform (this data is also public on-chain).
            </li>
            <li>
              <strong>whaile AI conversations:</strong> recent messages kept to maintain context.
            </li>
            <li>
              <strong>Technical data:</strong> access logs, IP address, device, and browser, used for security and diagnostics.
            </li>
          </ul>
          <p>Do not send seed phrases, passwords, documents, or sensitive data to whaile AI.</p>
          <p>
            whaile does not collect identity documents. When available, Pix and card KYC is performed by the partner institution under its own privacy policy.
          </p>
        </>
      ),
    },
    {
      title: "3. How we use data",
      content: (
        <ul className="list-disc pl-5 space-y-1">
          <li>Authenticate you and protect your account.</li>
          <li>Show portfolio, positions, and history.</li>
          <li>Allow whaile AI to reply with context and prepare operations, which are only executed with your confirmation.</li>
          <li>Send notifications and reports via WhatsApp, if you enable them.</li>
          <li>Prevent fraud and abuse.</li>
          <li>Comply with legal obligations.</li>
        </ul>
      ),
    },
    {
      title: "4. Legal bases",
      content: (
        <p>
          We process data based on contract performance (Terms of Use), consent (WhatsApp and optional notifications), legitimate interest (security and fraud prevention), and legal obligation.
        </p>
      ),
    },
    {
      title: "5. Who we share with",
      content: (
        <>
          <p>We share only what is necessary with:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Supabase:</strong> database, authentication, and backend.
            </li>
            <li>
              <strong>Privy:</strong> MPC/TEE wallet and social login.
            </li>
            <li>
              <strong>Helius:</strong> Solana RPC access.
            </li>
            <li>
              <strong>Jupiter:</strong> swap and lending routing.
            </li>
            <li>
              <strong>Meteora, Kamino, Jito, BlazeStake, Ondo Finance, Maple, Paxos, and Backed:</strong> protocols used in operations (they receive on-chain data such as the wallet address).
            </li>
            <li>
              <strong>Z-API:</strong> sending and receiving WhatsApp messages.
            </li>
            <li>
              <strong>Lovable AI Gateway and AI providers:</strong> processing whaile AI messages.
            </li>
            <li>
              <strong>Lovable:</strong> hosting and visit statistics.
            </li>
            <li>
              <strong>AwesomeAPI and CoinGecko:</strong> market quotes.
            </li>
            <li>
              <strong>Pix and card partner institutions (such as MoonPay),</strong> when available.
            </li>
          </ul>
          <p>We do not sell your personal data.</p>
        </>
      ),
    },
    {
      title: "6. International transfers",
      content: (
        <p>
          Some of these providers are outside Brazil. In those cases, transfers follow Article 33 of the LGPD and are made only as needed to provide the service.
        </p>
      ),
    },
    {
      title: "7. On-chain data",
      content: (
        <p>
          Every transaction is publicly recorded on the Solana blockchain and can be looked up by anyone via the wallet address. whaile cannot alter or delete those records.
        </p>
      ),
    },
    {
      title: "8. Retention",
      content: (
        <p>
          We keep data while your account is active and for the period required by law. You may request deletion at any time, except data the law requires us to keep and on-chain records.
        </p>
      ),
    },
    {
      title: "9. Your rights",
      content: (
        <>
          <p>You may request:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>confirmation and access to data;</li>
            <li>correction;</li>
            <li>anonymization, blocking, or deletion;</li>
            <li>portability;</li>
            <li>information about sharing;</li>
            <li>withdrawal of consent (for example, by disconnecting WhatsApp in Settings).</li>
          </ul>
          <p>
            Send requests to{" "}
            <a href="mailto:matfabra@whaile.com.br" className={linkClass}>
              matfabra@whaile.com.br
            </a>
            . We will respond within 15 days. You may also lodge a complaint with Brazil’s National Data Protection Authority (ANPD).
          </p>
        </>
      ),
    },
    {
      title: "10. Security",
      content: (
        <p>
          We use encryption in transit (HTTPS), restricted database access control (Row Level Security), social login, and MPC to protect wallet keys. No system is 100% secure. Protect your email, device, and credentials.
        </p>
      ),
    },
    {
      title: "11. Cookies and analytics",
      content: (
        <>
          <p>
            We use local storage (localStorage) for theme, session, and cache. We do not use third-party advertising cookies.
          </p>
          <p>
            Lovable, which hosts the site, measures visits without cookies, without storing anything on your device, without retaining IP addresses, and without identifying visitors. It records:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>pages visited and visit source;</li>
            <li>country, browser, system, and device type;</li>
            <li>time on site and load speed;</li>
            <li>errors and clicks.</li>
          </ul>
          <p>
            Clicks are recorded for all visitors. Pages visited, time on site, load speed, and errors are also recorded for all visitors, without cookies and without identifying anyone.
          </p>
          <p>
            Detailed data is kept for 90 days and daily summaries for one year. Lovable collects this data for us.{" "}
            <a href="https://lovable.dev/privacy" className={linkClass}>
              Lovable’s privacy policy
            </a>{" "}
            explains how it handles that data.
          </p>
        </>
      ),
    },
    {
      title: "12. Minors",
      content: <p>whaile is not intended for anyone under 18 and does not knowingly process their data.</p>,
    },
    {
      title: "13. Changes",
      content: <p>We may update this Policy and will announce material changes on the platform.</p>,
    },
  ],
};

export const privacyContent: Record<AppLocale, PrivacyContent> = { pt, en };

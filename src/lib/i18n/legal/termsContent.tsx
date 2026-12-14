import type { ReactNode } from "react";
import type { AppLocale } from "../locale";

export type LegalSection = {
  title: string;
  content: ReactNode;
};

export type TermsContent = {
  navTitle: string;
  cardTitle: string;
  updated: string;
  intro: ReactNode;
  sections: LegalSection[];
};

const linkClass = "text-primary hover:underline";

const pt: TermsContent = {
  navTitle: "Termos de Uso",
  cardTitle: "Termos de Uso da whaile",
  updated: "Última atualização: 4 de dezembro de 2026 · versão 2026-12-04.",
  intro: (
    <>
      Estes Termos regem o uso do site e do app whaile (whaile.com.br) e da whaile IA, inclusive pelo WhatsApp. A whaile é operada por WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA, CNPJ 69.329.533/0001-18, com sede em Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150 (&quot;whaile&quot;, &quot;nós&quot;).
    </>
  ),
  sections: [
    {
      title: "1. O que é a whaile",
      content: (
        <p>
          A whaile é uma interface de software para protocolos descentralizados na blockchain Solana (Mainnet). As operações são liquidadas diretamente na blockchain, por meio de protocolos de terceiros. A whaile não é banco, corretora, distribuidora, gestora de recursos nem instituição financeira, não custodia ativos de usuários e não garante rendimento. Nada na whaile é recomendação de investimento.
        </p>
      ),
    },
    {
      title: "2. Aceitação e elegibilidade",
      content: (
        <>
          <p>
            2.1. Ao criar uma conta, conectar uma carteira ou usar a whaile IA, você concorda com estes Termos, com a{" "}
            <a href="/privacy" className={linkClass}>
              Política de Privacidade
            </a>{" "}
            e com o{" "}
            <a href="/riscos" className={linkClass}>
              Aviso de Riscos
            </a>
            .
          </p>
          <p>2.2. Você declara que tem pelo menos 18 anos e capacidade civil plena.</p>
          <p>
            2.3. Você declara que não está sujeito a sanções internacionais e que não usa a whaile a partir de jurisdição onde o uso de cripto ou de algum ativo seja proibido. Alguns ativos, como os xStocks, não podem ser oferecidos nos Estados Unidos nem a &quot;US persons&quot;, nem em outras jurisdições restritas. Se esse for o seu caso, você não deve adquiri-los.
          </p>
        </>
      ),
    },
    {
      title: "3. Funcionalidades",
      content: (
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Carteira:</strong> carteira whaile (autocustodial, com infraestrutura MPC/TEE da Privy) ou carteiras externas Solana (Phantom, Solflare, Backpack, entre outras).
          </li>
          <li>
            <strong>Comprar tokens:</strong> criptomoedas e xStocks via Jupiter. Os xStocks são certificados tokenizados emitidos pela Backed Assets que acompanham o preço da ação de referência. Eles não são ações, não dão direito a voto nem a reivindicação sobre a empresa, e os dividendos são refletidos por ajuste de saldo, não pagos em dinheiro.
          </li>
          <li>
            <strong>Staking líquido:</strong> bSOL (BlazeStake) e jitoSOL (Jito).
          </li>
          <li>
            <strong>Liquidez:</strong> pools da Meteora DLMM com fluxo Zap-In.
          </li>
          <li>
            <strong>Emprestar:</strong> somente depósito de liquidez em protocolos de terceiros (como Kamino e Jupiter Lend). A whaile não oferece tomar emprestado.
          </li>
          <li>
            <strong>RWA:</strong> USDY (Ondo Finance), syrupUSDC (Maple) e PAXG (Paxos).
          </li>
          <li>
            <strong>whaile IA:</strong> assistente por chat e WhatsApp que informa, resume e prepara operações. A execução só acontece com a sua confirmação.
          </li>
          <li>
            <strong>Reais, Pix e cartão:</strong> quando disponíveis, serão oferecidos por instituições parceiras, responsáveis pela liquidação e pela verificação cadastral (KYC/AML) segundo as regras delas. A whaile não recebe nem guarda reais de usuários.
          </li>
        </ul>
      ),
    },
    {
      title: "4. Taxas",
      content: (
        <>
          <p>Além das taxas da rede Solana e dos protocolos de terceiros, a whaile cobra:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>0,1% sobre swaps e sobre operações de emprestar;</li>
            <li>5% sobre o rendimento gerado em staking, liquidez e RWA.</li>
          </ul>
          <p>
            Os valores aparecem antes da confirmação. Podemos alterar as taxas com aviso prévio na plataforma. Elas não se aplicam a operações já confirmadas.
          </p>
        </>
      ),
    },
    {
      title: "5. Autocustódia e segurança",
      content: (
        <>
          <p>5.1. A whaile não tem acesso às suas chaves privadas e não consegue movimentar, congelar, reverter ou recuperar os seus ativos.</p>
          <p>5.2. Transações na blockchain são irreversíveis. Confira endereço, ativo e valor antes de confirmar.</p>
          <p>5.3. Você é responsável por proteger o seu e-mail, o seu dispositivo e as suas credenciais. A perda deles pode causar perda total e definitiva dos fundos.</p>
          <p>5.4. A whaile nunca pede a sua seed phrase, a sua chave privada ou a sua senha, nem por chat, nem pelo WhatsApp, nem por e-mail.</p>
        </>
      ),
    },
    {
      title: "6. whaile IA",
      content: (
        <>
          <p>
            6.1. As respostas da whaile IA são geradas automaticamente, têm caráter informativo e educativo e podem conter erros, omissões ou dados desatualizados. Elas não são recomendação de investimento nem consultoria personalizada.
          </p>
          <p>
            6.2. Toda operação exige a sua confirmação explícita (na tela ou pelo link enviado no WhatsApp). A decisão e a responsabilidade são suas.
          </p>
        </>
      ),
    },
    {
      title: "6-A. Mensagens no WhatsApp",
      content: (
        <>
          <p>
            6-A.1. Ao marcar o consentimento destacado no aceite dos Termos (ou equivalente em Configurações), você autoriza a whaile a enviar mensagens no WhatsApp vinculadas ao número que você conectar: avisos da carteira, resumos, marcos, educação contextual e informações sobre produtos que você já utiliza. Isso não é recomendação de investimento; a decisão e a assinatura são sempre suas. Criptoativos podem perder todo o valor.
          </p>
          <p>
            6-A.2. Registramos a data, a hora e a versão dos Termos aceitos. Você pode cancelar as mensagens a qualquer momento respondendo <strong>parar</strong> no WhatsApp (ou desconectando o número nas Configurações). Após o cancelamento, não enviaremos novos avisos proativos até novo consentimento.
          </p>
          <p>
            6-A.3. Mensagens proativas respeitam limites de frequência e horário comercial em Brasília; o envio operacional (confirmações que você pediu) pode ocorrer quando a operação exigir.
          </p>
        </>
      ),
    },
    {
      title: "7. Riscos",
      content: (
        <p>
          Usar cripto e DeFi envolve riscos altos, inclusive o de perder todo o valor investido. Os principais riscos estão descritos no{" "}
          <a href="/riscos" className={linkClass}>
            Aviso de Riscos (/riscos)
          </a>
          , que faz parte destes Termos. Rentabilidade passada não garante rentabilidade futura. Os APYs exibidos são estimativas de terceiros e mudam.
        </p>
      ),
    },
    {
      title: "8. Condutas proibidas",
      content: (
        <>
          <p>É proibido usar a whaile para:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>lavagem de dinheiro, financiamento ao terrorismo, fraude ou qualquer atividade ilícita;</li>
            <li>manipulação de mercado, wash trading ou exploração de falhas;</li>
            <li>acesso automatizado não autorizado;</li>
            <li>uso de dados falsos ou de conta de outra pessoa.</li>
          </ul>
        </>
      ),
    },
    {
      title: "9. Tributos",
      content: (
        <p>Você é responsável por declarar e pagar os tributos sobre as suas operações e rendimentos, conforme a legislação aplicável.</p>
      ),
    },
    {
      title: "10. Suspensão e encerramento",
      content: (
        <p>
          Podemos limitar ou encerrar o acesso à interface em caso de violação destes Termos, de exigência legal ou de risco de segurança. Como os ativos ficam na sua carteira, você continua com acesso a eles por meio da própria blockchain ou de outra carteira compatível. Você pode encerrar a sua conta a qualquer momento em Configurações ou pelo e-mail de suporte.
        </p>
      ),
    },
    {
      title: "11. Disponibilidade e terceiros",
      content: (
        <>
          <p>
            11.1. A whaile depende da rede Solana, de provedores e de protocolos de terceiros, e pode ficar indisponível ou mudar funcionalidades por razões técnicas, de segurança ou regulatórias.
          </p>
          <p>11.2. A whaile não controla protocolos, emissores, links ou conteúdos de terceiros e não responde por eles.</p>
        </>
      ),
    },
    {
      title: "12. Limitação de responsabilidade",
      content: (
        <>
          <p>Na máxima extensão permitida pela lei brasileira, inclusive o Código de Defesa do Consumidor, a whaile não responde por perdas decorrentes de:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>variação de preços;</li>
            <li>falhas, ataques ou insolvência de protocolos e emissores de terceiros;</li>
            <li>indisponibilidade da rede Solana;</li>
            <li>erros do usuário ao assinar transações;</li>
            <li>perda de credenciais;</li>
            <li>decisões tomadas com base em conteúdo informativo, inclusive respostas da whaile IA.</li>
          </ul>
        </>
      ),
    },
    {
      title: "13. Propriedade intelectual e marcas de terceiros",
      content: (
        <p>
          A marca, o logo e o software da whaile pertencem a WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA. Nomes e marcas de terceiros citados (Solana, Jupiter, Kamino, Jito, BlazeStake, Meteora, Backed/xStocks, Ondo, Maple, Paxos, Apple, Tesla e outros) pertencem aos seus titulares. A whaile dá acesso a tokens e contratos públicos da rede Solana. Isso não indica parceria, endosso, afiliação ou distribuição pelos emissores ou pelas marcas.
        </p>
      ),
    },
    {
      title: "14. Alterações destes Termos",
      content: (
        <p>
          Podemos atualizar estes Termos. Mudanças relevantes serão avisadas na plataforma antes de valerem. Se você continuar usando a whaile depois disso, aceita a nova versão.
        </p>
      ),
    },
    {
      title: "15. Lei e foro",
      content: <p>Estes Termos são regidos pelas leis brasileiras. Fica eleito o foro do domicílio do usuário.</p>,
    },
    {
      title: "16. Contato",
      content: (
        <>
          <p>
            Suporte:{" "}
            <a href="mailto:matfabra@whaile.com.br" className={linkClass}>
              matfabra@whaile.com.br
            </a>
          </p>
          <p>
            Privacidade (encarregado de dados):{" "}
            <a href="mailto:matfabra@whaile.com.br" className={linkClass}>
              matfabra@whaile.com.br
            </a>
          </p>
          <p>WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA · CNPJ 69.329.533/0001-18 · Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150</p>
        </>
      ),
    },
  ],
};

const en: TermsContent = {
  navTitle: "Terms of Use",
  cardTitle: "whaile Terms of Use",
  updated: "Last updated: December 4, 2026 · version 2026-12-04.",
  intro: (
    <>
      These Terms govern use of the whaile website and app (whaile.com.br) and of whaile AI, including via WhatsApp. whaile is operated by WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA, CNPJ 69.329.533/0001-18, with registered office at Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150 (&quot;whaile&quot;, &quot;we&quot;).
    </>
  ),
  sections: [
    {
      title: "1. What whaile is",
      content: (
        <p>
          whaile is a software interface for decentralized protocols on the Solana blockchain (Mainnet). Transactions are settled directly on-chain through third-party protocols. whaile is not a bank, broker, distributor, asset manager, or financial institution; it does not custody user assets and does not guarantee returns. Nothing on whaile is investment advice.
        </p>
      ),
    },
    {
      title: "2. Acceptance and eligibility",
      content: (
        <>
          <p>
            2.1. By creating an account, connecting a wallet, or using whaile AI, you agree to these Terms, the{" "}
            <a href="/privacy" className={linkClass}>
              Privacy Policy
            </a>
            , and the{" "}
            <a href="/riscos" className={linkClass}>
              Risk Notice
            </a>
            .
          </p>
          <p>2.2. You represent that you are at least 18 years old and have full legal capacity.</p>
          <p>
            2.3. You represent that you are not subject to international sanctions and that you do not use whaile from a jurisdiction where crypto or a given asset is prohibited. Some assets, such as xStocks, may not be offered in the United States or to &quot;US persons&quot;, or in other restricted jurisdictions. If that applies to you, you must not acquire them.
          </p>
        </>
      ),
    },
    {
      title: "3. Features",
      content: (
        <ul className="list-disc pl-5 space-y-1">
          <li>
            <strong>Wallet:</strong> whaile wallet (self-custodial, with Privy MPC/TEE infrastructure) or external Solana wallets (Phantom, Solflare, Backpack, among others).
          </li>
          <li>
            <strong>Buy tokens:</strong> cryptocurrencies and xStocks via Jupiter. xStocks are tokenized certificates issued by Backed Assets that track the reference stock price. They are not shares, confer no voting rights or claim on the company, and dividends are reflected as balance adjustments, not paid in cash.
          </li>
          <li>
            <strong>Liquid staking:</strong> bSOL (BlazeStake) and jitoSOL (Jito).
          </li>
          <li>
            <strong>Liquidity:</strong> Meteora DLMM pools with Zap-In flow.
          </li>
          <li>
            <strong>Lend:</strong> liquidity deposits into third-party protocols only (such as Kamino and Jupiter Lend). whaile does not offer borrowing.
          </li>
          <li>
            <strong>RWA:</strong> USDY (Ondo Finance), syrupUSDC (Maple), and PAXG (Paxos).
          </li>
          <li>
            <strong>whaile AI:</strong> chat and WhatsApp assistant that informs, summarizes, and prepares operations. Execution only happens with your confirmation.
          </li>
          <li>
            <strong>Brazilian reais, Pix, and cards:</strong> when available, offered by partner institutions responsible for settlement and KYC/AML under their rules. whaile does not receive or hold user reais.
          </li>
        </ul>
      ),
    },
    {
      title: "4. Fees",
      content: (
        <>
          <p>In addition to Solana network fees and third-party protocol fees, whaile charges:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>0.1% on swaps and lending operations;</li>
            <li>5% on yield generated from staking, liquidity, and RWA.</li>
          </ul>
          <p>
            Amounts appear before confirmation. We may change fees with prior notice on the platform. Changes do not apply to already confirmed operations.
          </p>
        </>
      ),
    },
    {
      title: "5. Self-custody and security",
      content: (
        <>
          <p>5.1. whaile has no access to your private keys and cannot move, freeze, reverse, or recover your assets.</p>
          <p>5.2. Blockchain transactions are irreversible. Check address, asset, and amount before confirming.</p>
          <p>5.3. You are responsible for protecting your email, device, and credentials. Losing them may cause total and permanent loss of funds.</p>
          <p>5.4. whaile never asks for your seed phrase, private key, or password — not by chat, WhatsApp, or email.</p>
        </>
      ),
    },
    {
      title: "6. whaile AI",
      content: (
        <>
          <p>
            6.1. whaile AI responses are generated automatically, are informational and educational, and may contain errors, omissions, or outdated data. They are not investment advice or personalized consulting.
          </p>
          <p>
            6.2. Every operation requires your explicit confirmation (on screen or via the WhatsApp link). The decision and responsibility are yours.
          </p>
        </>
      ),
    },
    {
      title: "6-A. WhatsApp messages",
      content: (
        <>
          <p>
            6-A.1. By checking the highlighted consent when accepting the Terms (or the equivalent in Settings), you authorize whaile to send WhatsApp messages to the number you connect: wallet alerts, summaries, milestones, contextual education, and information about products you already use. This is not investment advice; the decision and signature are always yours. Crypto assets can lose all of their value.
          </p>
          <p>
            6-A.2. We record the date, time, and version of the Terms accepted. You may cancel messages at any time by replying <strong>stop</strong> on WhatsApp (or disconnecting the number in Settings). After cancellation, we will not send new proactive alerts until new consent.
          </p>
          <p>
            6-A.3. Proactive messages respect frequency limits and Brasília business hours; operational sends (confirmations you requested) may occur when the operation requires it.
          </p>
        </>
      ),
    },
    {
      title: "7. Risks",
      content: (
        <p>
          Using crypto and DeFi involves high risk, including losing all invested value. The main risks are described in the{" "}
          <a href="/riscos" className={linkClass}>
            Risk Notice (/riscos)
          </a>
          , which forms part of these Terms. Past performance does not guarantee future results. Displayed APYs are third-party estimates and change.
        </p>
      ),
    },
    {
      title: "8. Prohibited conduct",
      content: (
        <>
          <p>You may not use whaile for:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>money laundering, terrorist financing, fraud, or any illegal activity;</li>
            <li>market manipulation, wash trading, or exploiting vulnerabilities;</li>
            <li>unauthorized automated access;</li>
            <li>using false data or another person&apos;s account.</li>
          </ul>
        </>
      ),
    },
    {
      title: "9. Taxes",
      content: (
        <p>You are responsible for declaring and paying taxes on your operations and yields under applicable law.</p>
      ),
    },
    {
      title: "10. Suspension and termination",
      content: (
        <p>
          We may limit or terminate interface access for Terms violations, legal requirements, or security risk. Because assets stay in your wallet, you retain access via the blockchain itself or another compatible wallet. You may close your account at any time in Settings or via the support email.
        </p>
      ),
    },
    {
      title: "11. Availability and third parties",
      content: (
        <>
          <p>
            11.1. whaile depends on the Solana network, providers, and third-party protocols, and may become unavailable or change features for technical, security, or regulatory reasons.
          </p>
          <p>11.2. whaile does not control third-party protocols, issuers, links, or content and is not responsible for them.</p>
        </>
      ),
    },
    {
      title: "12. Limitation of liability",
      content: (
        <>
          <p>To the maximum extent permitted by Brazilian law, including the Consumer Defense Code, whaile is not liable for losses arising from:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>price variation;</li>
            <li>failures, attacks, or insolvency of third-party protocols and issuers;</li>
            <li>Solana network unavailability;</li>
            <li>user errors when signing transactions;</li>
            <li>loss of credentials;</li>
            <li>decisions based on informational content, including whaile AI responses.</li>
          </ul>
        </>
      ),
    },
    {
      title: "13. Intellectual property and third-party marks",
      content: (
        <p>
          The whaile brand, logo, and software belong to WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA. Third-party names and marks cited (Solana, Jupiter, Kamino, Jito, BlazeStake, Meteora, Backed/xStocks, Ondo, Maple, Paxos, Apple, Tesla, and others) belong to their owners. whaile provides access to public Solana tokens and contracts. That does not indicate partnership, endorsement, affiliation, or distribution by the issuers or brands.
        </p>
      ),
    },
    {
      title: "14. Changes to these Terms",
      content: (
        <p>
          We may update these Terms. Material changes will be announced on the platform before they take effect. Continuing to use whaile afterward means you accept the new version.
        </p>
      ),
    },
    {
      title: "15. Governing law and venue",
      content: <p>These Terms are governed by Brazilian law. Venue is the user&apos;s domicile.</p>,
    },
    {
      title: "16. Contact",
      content: (
        <>
          <p>
            Support:{" "}
            <a href="mailto:matfabra@whaile.com.br" className={linkClass}>
              matfabra@whaile.com.br
            </a>
          </p>
          <p>
            Privacy (data protection officer):{" "}
            <a href="mailto:matfabra@whaile.com.br" className={linkClass}>
              matfabra@whaile.com.br
            </a>
          </p>
          <p>WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA · CNPJ 69.329.533/0001-18 · Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150</p>
        </>
      ),
    },
  ],
};

export const termsContent: Record<AppLocale, TermsContent> = { pt, en };

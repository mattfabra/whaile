import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LegalEmails } from '@/components/legal/LegalEmails';
import { LEGAL_LAST_UPDATED, GENERAL_DISCLAIMER, RAMP_PARTNER_NOTICE } from '@/config/legal';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-2">
    <h2 className="text-xl font-semibold text-foreground">{title}</h2>
    <div className="text-sm text-muted-foreground space-y-2 leading-relaxed">{children}</div>
  </section>
);

const TermsOfService: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">Termos de Uso</h1>
      </div>

      <div className="container mx-auto py-6 px-4 max-w-3xl lg:max-w-5xl lg:px-6 lg:py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Termos de Uso da Whaile</CardTitle>
            <p className="text-xs text-muted-foreground">{LEGAL_LAST_UPDATED}</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <Section title="1. Sobre a Whaile">
              <p>
                A Whaile é uma plataforma de finanças descentralizadas (DeFi) construída sobre a blockchain
                <strong> Solana (Mainnet)</strong>, com foco em usuários brasileiros. Oferecemos acesso simplificado, em
                português e em reais, a operações on-chain reais. A Whaile <strong>não é banco, corretora, gestora
                de recursos, DTVM nem instituição financeira regulada pelo Banco Central ou pela CVM</strong>.
              </p>
              <p>
                A whaile é uma interface de software para protocolos descentralizados na blockchain Solana: todas as
                operações são liquidadas diretamente na blockchain, através de protocolos de terceiros. Você mantém a
                autocustódia dos seus ativos.
              </p>
            </Section>

            <Section title="2. Aceitação dos Termos">
              <p>
                Ao criar sua conta ou conectar uma carteira externa, você declara ter no mínimo 18 anos, ter capacidade
                civil e concorda integralmente com estes Termos e com a nossa
                <a href="/privacy" className="text-primary hover:underline"> Política de Privacidade</a>.
              </p>
            </Section>

            <Section title="3. O que você pode fazer na Whaile">
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Carteira digital:</strong> carteira whaile (autocustodial, com infraestrutura MPC/TEE da Privy) ou conexão com carteiras externas Solana (Phantom, Solflare, Backpack, etc.).</li>
                <li><strong>Comprar tokens:</strong> Criptomoedas e xStocks, via Jupiter (tokens da Backed Assets que acompanham o preço do ativo subjacente).</li>
                <li><strong>Adicionar fundos (onramp):</strong> transferências via Pix e conversões fiat-cripto (on/off-ramp) são processadas por instituição parceira, responsável pela liquidação e pela verificação cadastral (KYC/AML). Cartão via provedores parceiros como MoonPay.</li>
                <li><strong>Emprestar (Lending):</strong> exclusivamente fornecimento de liquidez para rendimento (depósitos remunerados via protocolos descentralizados de terceiros, como Kamino Finance e Jupiter Lend). A modalidade de tomar emprestado com garantia (borrowing) não está em funcionamento e não é oferecida pela interface.</li>
                <li><strong>Staking líquido:</strong> bSOL (BlazeStake) e jitoSOL (Jito).</li>
                <li><strong>Liquidez:</strong> pools na <strong>Meteora DLMM</strong> com fluxo exclusivo de Zap-In (pagando com um único token).</li>
                <li><strong>Renda Real (RWA):</strong> USDY emitido por ONDO Finance: Nota de Rendimento Lastreada em Ativos do Tesouro dos EUA; syrupUSDC emitido por MAPLE: Token de Crédito Privado Americano; e Ouro Digital via <strong>PAXG</strong> (Paxos).</li>
                <li><strong>Whaile (IA):</strong> co-piloto financeiro por chat e WhatsApp, que informa, sugere e executa operações mediante sua confirmação.</li>
              </ul>
            </Section>

            <Section title="4. Taxas da Whaile">
              <p>Além das taxas de rede (gás da Solana) e das taxas dos protocolos de terceiros:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>0,1%</strong> sobre swaps e sobre operações de emprestar.</li>
                <li><strong>5%</strong> sobre o rendimento gerado em Staking, Liquidez, Farming e RWA.</li>
              </ul>
              <p>Todos os valores são exibidos antes da confirmação da operação.</p>
            </Section>

            <Section title="5. Autocustódia e chaves">
              <p>
                A whaile não realiza custódia de fundos e não tem acesso às chaves privadas dos usuários. As carteiras
                integradas utilizam a infraestrutura da Privy com computação multipartidária (MPC) e ambientes de execução
                segura (TEE), assegurando que apenas você autoriza transações ou exporta suas credenciais. Carteiras externas são controladas exclusivamente por você. Perda de credenciais de acesso,
                dispositivo ou seed phrase pode resultar em <strong>perda total e irreversível</strong> dos fundos, sem
                que a Whaile possa recuperá-los.
              </p>
            </Section>

            <Section title="6. Riscos">
              <div className="bg-warning/10 border border-warning/30 p-4 rounded-lg space-y-2">
                <p className="font-semibold text-foreground">Aviso importante de risco:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Criptoativos são de alto risco e alta volatilidade, você pode perder todo o valor investido.</li>
                  <li>Rentabilidade passada não garante rentabilidade futura. APYs exibidos são estimativas de terceiros e podem variar.</li>
                  <li>Protocolos DeFi (Meteora, Kamino, Jito, BlazeStake, Ondo, Paxos, Backed, Jupiter) possuem riscos próprios de smart contract, oráculo e liquidez.</li>
                  <li>Em pools de liquidez existe risco de <em>impermanent loss</em>.</li>
                  <li>Empréstimos podem ser liquidados se a garantia ficar abaixo do limite exigido pelo protocolo.</li>
                  <li>Tokens de ações (xStocks) e RWAs dependem do emissor e da regulamentação aplicável.</li>
                  <li>O ambiente regulatório de cripto no Brasil e no exterior está em evolução.</li>
                </ul>
                <p>{GENERAL_DISCLAIMER}</p>
              </div>
            </Section>

            <Section title="7. Whaile, IA e execução automatizada">
              <p>
                A Whaile é uma assistente de IA. Sugestões, resumos de mercado e notícias têm caráter <strong>informativo</strong>
                e não constituem recomendação personalizada de investimento. Toda operação executada pela Whaile exige sua
                confirmação explícita (na tela ou via link do WhatsApp), e você é o único responsável pelas decisões tomadas.
              </p>
            </Section>

            <Section title="8. Condutas proibidas">
              <ul className="list-disc pl-5 space-y-1">
                <li>Uso da plataforma para lavagem de dinheiro, financiamento ao terrorismo ou qualquer atividade ilícita.</li>
                <li>Manipulação de mercado, wash trading ou exploração de vulnerabilidades.</li>
                <li>Uso de bots ou automações não autorizadas.</li>
                <li>Fornecimento de dados falsos ou uso da conta de terceiros.</li>
              </ul>
            </Section>

            <Section title="9. Disponibilidade e alterações">
              <p>
                A Whaile pode alterar, suspender ou descontinuar funcionalidades a qualquer momento, especialmente por
                razões técnicas, de segurança, integração de terceiros ou regulatórias.
              </p>
            </Section>

            <Section title="10. Limitação de responsabilidade">
              <p>
                Na máxima extensão permitida pela legislação brasileira, a Whaile não se responsabiliza por perdas
                decorrentes de: variação de preço dos ativos, falhas de protocolos de terceiros, ataques a smart contracts,
                indisponibilidade da rede Solana, erros do usuário na assinatura de transações, perda de credenciais ou
                decisões de investimento tomadas com base em conteúdo informativo da Whaile.
              </p>
            </Section>

            <Section title="11. Legislação aplicável">
              <p>
                Estes Termos são regidos pelas leis da República Federativa do Brasil. Fica eleito o foro do domicílio
                do usuário para resolver eventuais controvérsias.
              </p>
            </Section>

            <Section title="12. Contato">
              <p>
                Suporte e encarregado de privacidade: <LegalEmails />.
              </p>
            </Section>

            <Section title="13. Propriedade intelectual, marcas e tokens de terceiros">
              <p>
                Nomes, marcas e logotipos de terceiros (incluindo Solana, Jupiter, Kamino, Jito, BlazeStake, Meteora,
                Backed Assets / xStocks, Ondo Finance / USDY, Maple Finance / syrupUSDC, Paxos / PAXG, Apple, Tesla e demais
                empresas citadas) pertencem exclusivamente aos seus respectivos titulares e emissores.
              </p>
              <p>
                A whaile exibe e permite acessar, via protocolos descentralizados como a Jupiter, tokens e contratos
                inteligentes públicos existentes na rede Solana.
              </p>
              <p>
                A disponibilização da interface não constitui parceria, endosso, afiliação, representação ou distribuição
                pelos respectivos emissores ou marcas.
              </p>
            </Section>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TermsOfService;

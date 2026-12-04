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
            <CardTitle className="text-2xl">Termos de Uso da whaile</CardTitle>
            <p className="text-xs text-muted-foreground">Última atualização: 4 de dezembro de 2026 · versão 2026-12-04.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-sm text-muted-foreground leading-relaxed">
              Estes Termos regem o uso do site e do app whaile (whaile.com.br) e da whaile IA, inclusive pelo WhatsApp. A whaile é operada por WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA, CNPJ 69.329.533/0001-18, com sede em Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150 ("whaile", "nós").
            </div>

            <Section title="1. O que é a whaile">
              <p>
                A whaile é uma interface de software para protocolos descentralizados na blockchain Solana (Mainnet). As operações são liquidadas diretamente na blockchain, por meio de protocolos de terceiros. A whaile não é banco, corretora, distribuidora, gestora de recursos nem instituição financeira, não custodia ativos de usuários e não garante rendimento. Nada na whaile é recomendação de investimento.
              </p>
            </Section>

            <Section title="2. Aceitação e elegibilidade">
              <p>
                2.1. Ao criar uma conta, conectar uma carteira ou usar a whaile IA, você concorda com estes Termos, com a <a href="/privacy" className="text-primary hover:underline">Política de Privacidade</a> e com o <a href="/riscos" className="text-primary hover:underline">Aviso de Riscos</a>.
              </p>
              <p>2.2. Você declara que tem pelo menos 18 anos e capacidade civil plena.</p>
              <p>
                2.3. Você declara que não está sujeito a sanções internacionais e que não usa a whaile a partir de jurisdição onde o uso de cripto ou de algum ativo seja proibido. Alguns ativos, como os xStocks, não podem ser oferecidos nos Estados Unidos nem a "US persons", nem em outras jurisdições restritas. Se esse for o seu caso, você não deve adquiri-los.
              </p>
            </Section>

            <Section title="3. Funcionalidades">
              <ul className="list-disc pl-5 space-y-1">
                <li><strong>Carteira:</strong> carteira whaile (autocustodial, com infraestrutura MPC/TEE da Privy) ou carteiras externas Solana (Phantom, Solflare, Backpack, entre outras).</li>
                <li><strong>Comprar tokens:</strong> criptomoedas e xStocks via Jupiter. Os xStocks são certificados tokenizados emitidos pela Backed Assets que acompanham o preço da ação de referência. Eles não são ações, não dão direito a voto nem a reivindicação sobre a empresa, e os dividendos são refletidos por ajuste de saldo, não pagos em dinheiro.</li>
                <li><strong>Staking líquido:</strong> bSOL (BlazeStake) e jitoSOL (Jito).</li>
                <li><strong>Liquidez:</strong> pools da Meteora DLMM com fluxo Zap-In.</li>
                <li><strong>Emprestar:</strong> somente depósito de liquidez em protocolos de terceiros (como Kamino e Jupiter Lend). A whaile não oferece tomar emprestado.</li>
                <li><strong>RWA:</strong> USDY (Ondo Finance), syrupUSDC (Maple) e PAXG (Paxos).</li>
                <li><strong>whaile IA:</strong> assistente por chat e WhatsApp que informa, resume e prepara operações. A execução só acontece com a sua confirmação.</li>
                <li><strong>Reais, Pix e cartão:</strong> quando disponíveis, serão oferecidos por instituições parceiras, responsáveis pela liquidação e pela verificação cadastral (KYC/AML) segundo as regras delas. A whaile não recebe nem guarda reais de usuários.</li>
              </ul>
            </Section>

            <Section title="4. Taxas">
              <p>Além das taxas da rede Solana e dos protocolos de terceiros, a whaile cobra:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>0,1% sobre swaps e sobre operações de emprestar;</li>
                <li>5% sobre o rendimento gerado em staking, liquidez e RWA.</li>
              </ul>
              <p>
                Os valores aparecem antes da confirmação. Podemos alterar as taxas com aviso prévio na plataforma. Elas não se aplicam a operações já confirmadas.
              </p>
            </Section>

            <Section title="5. Autocustódia e segurança">
              <p>5.1. A whaile não tem acesso às suas chaves privadas e não consegue movimentar, congelar, reverter ou recuperar os seus ativos.</p>
              <p>5.2. Transações na blockchain são irreversíveis. Confira endereço, ativo e valor antes de confirmar.</p>
              <p>5.3. Você é responsável por proteger o seu e-mail, o seu dispositivo e as suas credenciais. A perda deles pode causar perda total e definitiva dos fundos.</p>
              <p>5.4. A whaile nunca pede a sua seed phrase, a sua chave privada ou a sua senha, nem por chat, nem pelo WhatsApp, nem por e-mail.</p>
            </Section>

            <Section title="6. whaile IA">
              <p>
                6.1. As respostas da whaile IA são geradas automaticamente, têm caráter informativo e educativo e podem conter erros, omissões ou dados desatualizados. Elas não são recomendação de investimento nem consultoria personalizada.
              </p>
              <p>
                6.2. Toda operação exige a sua confirmação explícita (na tela ou pelo link enviado no WhatsApp). A decisão e a responsabilidade são suas.
              </p>
            </Section>

            <Section title="6-A. Mensagens no WhatsApp">
              <p>
                6-A.1. Ao marcar o consentimento destacado no aceite dos Termos (ou equivalente em Configurações), você autoriza a whaile a enviar mensagens no WhatsApp vinculadas ao número que você conectar: avisos da carteira, resumos, marcos, educação contextual e informações sobre produtos que você já utiliza. Isso não é recomendação de investimento; a decisão e a assinatura são sempre suas. Criptoativos podem perder todo o valor.
              </p>
              <p>
                6-A.2. Registramos a data, a hora e a versão dos Termos aceitos. Você pode cancelar as mensagens a qualquer momento respondendo <strong>parar</strong> no WhatsApp (ou desconectando o número nas Configurações). Após o cancelamento, não enviaremos novos avisos proativos até novo consentimento.
              </p>
              <p>
                6-A.3. Mensagens proativas respeitam limites de frequência e horário comercial em Brasília; o envio operacional (confirmações que você pediu) pode ocorrer quando a operação exigir.
              </p>
            </Section>

            <Section title="7. Riscos">
              <p>
                Usar cripto e DeFi envolve riscos altos, inclusive o de perder todo o valor investido. Os principais riscos estão descritos no <a href="/riscos" className="text-primary hover:underline">Aviso de Riscos (/riscos)</a>, que faz parte destes Termos. Rentabilidade passada não garante rentabilidade futura. Os APYs exibidos são estimativas de terceiros e mudam.
              </p>
            </Section>

            <Section title="8. Condutas proibidas">
              <p>É proibido usar a whaile para:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>lavagem de dinheiro, financiamento ao terrorismo, fraude ou qualquer atividade ilícita;</li>
                <li>manipulação de mercado, wash trading ou exploração de falhas;</li>
                <li>acesso automatizado não autorizado;</li>
                <li>uso de dados falsos ou de conta de outra pessoa.</li>
              </ul>
            </Section>

            <Section title="9. Tributos">
              <p>Você é responsável por declarar e pagar os tributos sobre as suas operações e rendimentos, conforme a legislação aplicável.</p>
            </Section>

            <Section title="10. Suspensão e encerramento">
              <p>
                Podemos limitar ou encerrar o acesso à interface em caso de violação destes Termos, de exigência legal ou de risco de segurança. Como os ativos ficam na sua carteira, você continua com acesso a eles por meio da própria blockchain ou de outra carteira compatível. Você pode encerrar a sua conta a qualquer momento em Configurações ou pelo e-mail de suporte.
              </p>
            </Section>

            <Section title="11. Disponibilidade e terceiros">
              <p>
                11.1. A whaile depende da rede Solana, de provedores e de protocolos de terceiros, e pode ficar indisponível ou mudar funcionalidades por razões técnicas, de segurança ou regulatórias.
              </p>
              <p>11.2. A whaile não controla protocolos, emissores, links ou conteúdos de terceiros e não responde por eles.</p>
            </Section>

            <Section title="12. Limitação de responsabilidade">
              <p>Na máxima extensão permitida pela lei brasileira, inclusive o Código de Defesa do Consumidor, a whaile não responde por perdas decorrentes de:</p>
              <ul className="list-disc pl-5 space-y-1">
                <li>variação de preços;</li>
                <li>falhas, ataques ou insolvência de protocolos e emissores de terceiros;</li>
                <li>indisponibilidade da rede Solana;</li>
                <li>erros do usuário ao assinar transações;</li>
                <li>perda de credenciais;</li>
                <li>decisões tomadas com base em conteúdo informativo, inclusive respostas da whaile IA.</li>
              </ul>
            </Section>

            <Section title="13. Propriedade intelectual e marcas de terceiros">
              <p>
                A marca, o logo e o software da whaile pertencem a WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA. Nomes e marcas de terceiros citados (Solana, Jupiter, Kamino, Jito, BlazeStake, Meteora, Backed/xStocks, Ondo, Maple, Paxos, Apple, Tesla e outros) pertencem aos seus titulares. A whaile dá acesso a tokens e contratos públicos da rede Solana. Isso não indica parceria, endosso, afiliação ou distribuição pelos emissores ou pelas marcas.
              </p>
            </Section>

            <Section title="14. Alterações destes Termos">
              <p>
                Podemos atualizar estes Termos. Mudanças relevantes serão avisadas na plataforma antes de valerem. Se você continuar usando a whaile depois disso, aceita a nova versão.
              </p>
            </Section>

            <Section title="15. Lei e foro">
              <p>Estes Termos são regidos pelas leis brasileiras. Fica eleito o foro do domicílio do usuário.</p>
            </Section>

            <Section title="16. Contato">
              <p>Suporte: <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">matfabra@whaile.com.br</a></p>
              <p>Privacidade (encarregado de dados): <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">matfabra@whaile.com.br</a></p>
              <p>WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA · CNPJ 69.329.533/0001-18 · Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150</p>
            </Section>
          </CardContent>
        </Card>
        <LegalFooter />
      </div>
    </div>
  );
};

export default TermsOfService;

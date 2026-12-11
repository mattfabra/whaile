import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Wallet, TrendingUp, Coins, Landmark, Sparkles, MessageCircle, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LegalFooter } from '@/components/legal/LegalFooter';

const Feature: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <div className="flex gap-3 p-4 rounded-lg border border-border bg-muted/30">
    <div className="text-primary shrink-0 mt-0.5">{icon}</div>
    <div className="space-y-1">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <p className="text-xs text-muted-foreground leading-relaxed">{children}</p>
    </div>
  </div>
);

const About: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">Sobre a whaile</h1>
      </div>

      <div className="container mx-auto py-6 px-4 max-w-3xl space-y-6 lg:max-w-5xl lg:px-6 lg:py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Sobre a whaile</CardTitle>
            <p className="text-sm text-muted-foreground">
              Cripto e DeFi na Solana, em português, sem complicação.
            </p>
          </CardHeader>
          <CardContent className="space-y-6 text-sm text-muted-foreground leading-relaxed">
            <section className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground">Nossa missão</h2>
              <p>
                A whaile existe para que qualquer pessoa no Brasil consiga usar cripto e finanças descentralizadas sem jargão em inglês, sem dezenas de carteiras e sem redes confusas. Você vê tudo em português, com valores em reais, e conta com a whaile IA para explicar cada passo.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-xl font-semibold text-foreground">O que é a whaile</h2>
              <p>
                A whaile é uma interface de software para protocolos descentralizados na blockchain Solana. Ela não guarda o seu dinheiro: as operações são liquidadas diretamente na blockchain, por meio de protocolos de terceiros, e os ativos ficam na sua carteira. A whaile não tem acesso às suas chaves privadas e não consegue movimentar, bloquear ou recuperar os seus fundos.
              </p>
            </section>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">O que você pode fazer</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Feature icon={<Wallet className="h-5 w-5" />} title="Carteira">
              crie a carteira whaile (infraestrutura Privy, com MPC/TEE e sem seed phrase) ou conecte Phantom, Solflare, Backpack e outras carteiras Solana.
            </Feature>
            <Feature icon={<Coins className="h-5 w-5" />} title="Comprar ações e criptos">
              criptomoedas e xStocks via Jupiter. Os xStocks são tokens emitidos pela Backed Assets que acompanham o preço de ações (por exemplo, AAPLx acompanha a Apple). Eles não são ações e não dão direitos de acionista.
            </Feature>
            <Feature icon={<TrendingUp className="h-5 w-5" />} title="Staking líquido">
              bSOL (BlazeStake) e jitoSOL (Jito).
            </Feature>
            <Feature icon={<Sparkles className="h-5 w-5" />} title="Liquidez">
              pools da Meteora DLMM com Zap-In, em que você deposita usando um único token.
            </Feature>
            <Feature icon={<Landmark className="h-5 w-5" />} title="Emprestar (lending)">
              depósitos em protocolos de terceiros, como Kamino e Jupiter Lend. Tomar emprestado não está disponível.
            </Feature>
            <Feature icon={<ShieldCheck className="h-5 w-5" />} title="RWA">
              USDY (Ondo Finance), syrupUSDC (Maple) e PAXG (Paxos, lastreado em ouro).
            </Feature>
            <Feature icon={<MessageCircle className="h-5 w-5" />} title="whaile IA">
              uma assistente no app e no WhatsApp que explica, resume o mercado, envia alertas e prepara operações. Nada é executado sem a sua confirmação.
            </Feature>
            <Feature icon={<Coins className="h-5 w-5" />} title="Reais e Pix">
              quando disponível, a conversão entre reais e cripto será feita por instituições parceiras, que cuidam da liquidação e da verificação cadastral (KYC).
            </Feature>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Como a whaile ganha dinheiro</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground leading-relaxed">
            <p>
              Além das taxas da rede Solana e dos protocolos, a whaile cobra 0,1% sobre swaps e operações de emprestar e 5% sobre o rendimento gerado em staking, liquidez e RWA. Todos os valores aparecem antes de você confirmar.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Transparência</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-4 leading-relaxed">
            <p>
              A whaile não é banco, corretora, gestora nem instituição financeira, e não garante rendimento. Preços e retornos variam com o mercado, e você pode perder o valor investido. Nada na whaile é recomendação de investimento. Toda transação pode ser conferida publicamente na blockchain Solana pelo endereço da sua carteira.
            </p>
            <p>
              Leia também: <a href="/terms" className="text-primary hover:underline">Termos de Uso</a> · <a href="/privacy" className="text-primary hover:underline">Política de Privacidade</a> · <a href="/riscos" className="text-primary hover:underline">Aviso de Riscos</a>.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Quem somos</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-4 leading-relaxed">
            <p>
              whaile é uma marca de WHAILE DESENVOLVIMENTO DE SOFTWARE LTDA, CNPJ 69.329.533/0001-18, com sede em Rua Pais Leme, 215, Conj. 1713, Pinheiros, São Paulo/SP, CEP 05424-150.
            </p>
            <p>Contato: <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">matfabra@whaile.com.br</a></p>
            <p>
              Nomes e marcas de terceiros citados (Solana, Jupiter, Kamino, Jito, BlazeStake, Meteora, Backed/xStocks, Ondo, Maple, Paxos, Apple, Tesla e outros) pertencem aos seus titulares. Citá-los não indica parceria, endosso ou afiliação.
            </p>
            <p className="text-xs">Última atualização: 25 de novembro de 2026.</p>
          </CardContent>
        </Card>
        <LegalFooter />
      </div>
    </div>
  );
};

export default About;

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Wallet, TrendingUp, Coins, Landmark, Sparkles, MessageCircle, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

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
        <h1 className="text-lg font-semibold text-foreground">Sobre a Whaile</h1>
      </div>

      <div className="container mx-auto py-6 px-4 max-w-3xl space-y-6 lg:max-w-5xl lg:px-6 lg:py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Whaile</CardTitle>
            <p className="text-sm text-muted-foreground">
              O jeito mais simples de investir em cripto e DeFi, em português e em reais.
            </p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-muted-foreground leading-relaxed">
            <p>
              A Whaile é uma plataforma brasileira de <strong>finanças descentralizadas</strong> construída
              sobre a blockchain <strong>Solana</strong>. Nosso objetivo é remover a complexidade típica do
              universo cripto, jargões em inglês, múltiplas carteiras, redes confusas, para que qualquer
              pessoa possa participar de operações on-chain reais com a mesma facilidade de usar um app de banco.
            </p>
            <p>
              Todas as operações realizadas na Whaile são <strong>reais e on-chain</strong>, liquidadas
              diretamente na Solana através de protocolos consolidados. Você mantém a autocustódia dos ativos:
              a Whaile nunca tem acesso à sua chave privada.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">O que você faz na Whaile</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            <Feature icon={<Wallet className="h-5 w-5" />} title="Carteira Whaile e carteiras externas">
              Crie sua Whaile Wallet (MPC via Privy, sem seed phrase) ou conecte Phantom, Solflare, Backpack
              e outras carteiras Solana.
            </Feature>
            <Feature icon={<Coins className="h-5 w-5" />} title="Comprar tokens e ações tokenizadas">
              Adquira criptomoedas e ações de empresas (xStocks da Backed Finance, como AAPLx, TSLAx) usando
              o Jupiter Aggregator. Adicione fundos via Pix, cartão, Apple Pay ou Google Pay pelo onramp do Privy.
            </Feature>
            <Feature icon={<TrendingUp className="h-5 w-5" />} title="Staking líquido">
              Renda em SOL com bSOL (BlazeStake) e jitoSOL (Jito), mantendo a liquidez do seu SOL.
            </Feature>
            <Feature icon={<Sparkles className="h-5 w-5" />} title="Liquidez com Zap-In">
              Adicione liquidez em pools da Meteora DLMM pagando com um único token, a Whaile cuida dos swaps
              e do depósito em uma única operação.
            </Feature>
            <Feature icon={<Landmark className="h-5 w-5" />} title="Emprestar (Lending)">
              Deposite SOL ou USDT como garantia e tome emprestado via Kamino Finance, com acompanhamento de
              saúde da posição.
            </Feature>
            <Feature icon={<ShieldCheck className="h-5 w-5" />} title="Renda Real (RWA)">
              <strong>Dólar Rendendo</strong> via Ondo USDY (títulos do tesouro americano tokenizados) e
              <strong> Ouro Digital</strong> via PAXG (Paxos, lastreado em ouro físico).
            </Feature>
            <Feature icon={<MessageCircle className="h-5 w-5" />} title="Whaile, seu co-piloto financeiro">
              Uma IA que fala português, entende reais, resume o mercado, envia alertas e relatórios pelo
              WhatsApp e executa operações mediante sua confirmação.
            </Feature>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Nossas taxas</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2 leading-relaxed">
            <p>Além das taxas de rede e dos protocolos parceiros, a Whaile cobra:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>0,1%</strong> em swaps e em operações de empréstimo.</li>
              <li><strong>5%</strong> sobre o rendimento gerado em Staking, Liquidez, Farming e RWA.</li>
            </ul>
            <p>Todos os valores são mostrados antes de você confirmar qualquer operação.</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Transparência e segurança</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2 leading-relaxed">
            <p>
              A Whaile <strong>não é banco, corretora nem instituição financeira regulada</strong>. Somos uma
              interface tecnológica para protocolos DeFi consolidados. Toda transação pode ser auditada
              publicamente na blockchain Solana pelo endereço da sua carteira.
            </p>
            <p>
              Leia também nossos <a href="/terms" className="text-primary hover:underline">Termos de Uso</a> e a
              <a href="/privacy" className="text-primary hover:underline"> Política de Privacidade</a>.
            </p>
            <p className="pt-2">Contato: <a href="mailto:whailecripto@gmail.com" className="text-primary hover:underline">whailecripto@gmail.com</a></p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default About;

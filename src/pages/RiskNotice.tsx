import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LegalFooter } from '@/components/legal/LegalFooter';

const RiskNotice: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg font-semibold text-foreground">Aviso de Riscos</h1>
      </div>

      <div className="container mx-auto py-6 px-4 max-w-3xl lg:max-w-5xl lg:px-6 lg:py-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Aviso de Riscos</CardTitle>
            <p className="text-xs text-muted-foreground">Última atualização: 25 de novembro de 2026.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-sm text-muted-foreground space-y-4 leading-relaxed">
              <p>Leia antes de usar a whaile. Nada aqui ou no app é recomendação de investimento.</p>
              <ul className="list-disc pl-5 space-y-2">
                <li><strong>Volatilidade:</strong> criptoativos podem subir ou cair muito em pouco tempo. Você pode perder todo o valor investido.</li>
                <li><strong>Sem garantia:</strong> a whaile não garante rendimento. APYs são estimativas de terceiros e mudam, e rentabilidade passada não garante rentabilidade futura.</li>
                <li><strong>Transações irreversíveis:</strong> operações na blockchain não podem ser desfeitas. Perder o acesso à carteira pode significar perda definitiva dos fundos.</li>
                <li><strong>Contratos inteligentes e protocolos:</strong> Jupiter, Kamino, Jupiter Lend, Meteora, Jito, BlazeStake e outros podem ter falhas, ataques, problemas de oráculo ou de liquidez.</li>
                <li><strong>Lending:</strong> com alta utilização, o saque pode ficar temporariamente indisponível. Falhas do protocolo podem causar perdas.</li>
                <li><strong>Liquidez:</strong> pools estão sujeitos a perda impermanente.</li>
                <li><strong>Staking líquido:</strong> bSOL e jitoSOL podem negociar abaixo do valor do SOL e dependem dos validadores e do protocolo.</li>
                <li><strong>Stablecoins e RWA:</strong> USDC, USDT, USDY, syrupUSDC e PAXG dependem dos seus emissores (Circle, Tether, Ondo, Maple, Paxos). Podem perder a paridade, ter resgate restrito ou sofrer com problemas do emissor ou do lastro.</li>
                <li>
                  <strong>xStocks:</strong> são certificados emitidos pela Backed Assets que acompanham o preço de ações, não as próprias ações.
                  <ul className="list-disc pl-5 mt-2 space-y-2">
                    <li>Não dão direito a voto nem a reivindicação sobre a empresa.</li>
                    <li>Os dividendos aparecem como ajuste de saldo.</li>
                    <li>O preço pode se descolar da ação fora do horário de mercado.</li>
                    <li>Não estão disponíveis nos EUA, para US persons, nem em outras jurisdições restritas.</li>
                  </ul>
                </li>
                <li><strong>whaile IA:</strong> as respostas podem estar erradas ou desatualizadas. Confira antes de confirmar qualquer operação.</li>
                <li><strong>Golpes:</strong> a whaile nunca pede a sua seed phrase, chave privada ou senha. Desconfie de links e perfis falsos.</li>
                <li><strong>Regulação:</strong> as regras sobre cripto no Brasil e no exterior estão mudando e podem afetar ativos, parceiros e funcionalidades.</li>
                <li><strong>Tributos:</strong> você é responsável por declarar e pagar os tributos sobre as suas operações.</li>
              </ul>
              <p>Dúvidas: <a href="mailto:matfabra@whaile.com.br" className="text-primary hover:underline">matfabra@whaile.com.br</a></p>
            </div>
          </CardContent>
        </Card>
        <LegalFooter />
      </div>
    </div>
  );
};

export default RiskNotice;

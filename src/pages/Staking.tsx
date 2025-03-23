
import React from "react";
import { Header } from "@/components/layout/Header";
import { StakingCard } from "@/components/staking/StakingCard";
import { Container } from "@/components/ui/container";
import { AIChat } from "@/components/chat/AIChat";
import { TestnetConfig } from "@/components/staking/TestnetConfig";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { InfoIcon } from "lucide-react";
import { stakingConfig } from "@/components/staking/config";

const Staking = () => {
  const { isConnected } = useWalletConnection();

  // Exemplo de cálculo para demonstração
  const exampleApy = 8.5;
  const dailyRate = stakingConfig.calculateDailyRate(exampleApy);
  const calculatedApy = stakingConfig.calculateAPY(dailyRate);

  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />
      <main className="px-4 py-6">
        <Container>
          <div className="max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold mb-6">Staking Platform</h1>
            <p className="text-muted-foreground mb-8">
              Earn passive income by staking your cryptocurrency assets on our secure platform.
              Choose from various staking pools with competitive APY rates.
            </p>
            
            <Alert className="mb-6">
              <InfoIcon className="h-4 w-4" />
              <AlertTitle>Como calculamos o APY</AlertTitle>
              <AlertDescription>
                O APY (Annual Percentage Yield) é calculado usando juros compostos diários. 
                Por exemplo, um APY de {exampleApy}% significa uma taxa diária de aproximadamente {(dailyRate * 100).toFixed(5)}%, 
                que resulta em um rendimento anual de {calculatedApy.toFixed(2)}% quando compostos diariamente.
              </AlertDescription>
            </Alert>
            
            {isConnected && (
              <Tabs defaultValue="staking" className="mb-8">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="staking">Staking</TabsTrigger>
                  <TabsTrigger value="testnet">Configurar Testnet</TabsTrigger>
                </TabsList>
                <TabsContent value="staking">
                  <StakingCard />
                </TabsContent>
                <TabsContent value="testnet">
                  <TestnetConfig />
                </TabsContent>
              </Tabs>
            )}
            
            {!isConnected && <StakingCard />}
          </div>
        </Container>
      </main>
      <AIChat />
    </div>
  );
};

export default Staking;

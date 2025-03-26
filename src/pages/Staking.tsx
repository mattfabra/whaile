
import React from "react";
import { Header } from "@/components/layout/Header";
import { StakingCard } from "@/components/staking/StakingCard";
import { Container } from "@/components/ui/container";
import { AIChat } from "@/components/chat/AIChat";
import { TestnetConfig } from "@/components/staking/TestnetConfig";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWalletConnection } from "@/contexts/WalletConnectionContext";

const Staking = () => {
  const { isConnected } = useWalletConnection();
  
  console.log("Staking page rendering, wallet connected:", isConnected);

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

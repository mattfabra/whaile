
import React from "react";
import { Header } from "@/components/layout/Header";
import { StakingCard } from "@/components/staking/StakingCard";
import { Container } from "@/components/ui/container";
import { AIChat } from "@/components/chat/AIChat";

const Staking = () => {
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
            <StakingCard />
          </div>
        </Container>
      </main>
      <AIChat />
    </div>
  );
};

export default Staking;

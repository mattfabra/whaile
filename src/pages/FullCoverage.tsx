
import React from "react";
import { Header } from "@/components/layout/Header";
import { InsurancePositionsList } from "@/components/insurance/InsurancePositionsList";
import { FullCoverageHeader } from "@/components/insurance/full-coverage/FullCoverageHeader";
import { FullCoverageForm } from "@/components/insurance/full-coverage/FullCoverageForm";
import { HowItWorksCard } from "@/components/insurance/full-coverage/HowItWorksCard";

const FullCoverage = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container max-w-3xl py-6 space-y-6">
        <FullCoverageHeader />
        <p className="text-muted-foreground">
          Proteção completa e unificada, combinando Blockchain + P2P com desconto.
        </p>
        
        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2">
            <FullCoverageForm />
          </div>
          
          <div className="space-y-6">
            <HowItWorksCard />
          </div>
        </div>
        
        <InsurancePositionsList />
      </main>
    </div>
  );
};

export default FullCoverage;

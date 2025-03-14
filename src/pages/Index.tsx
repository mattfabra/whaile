import { useState } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, GraduationCap, ChevronDown, ChevronUp, Maximize } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { StakingCard } from "@/components/staking/StakingCard";
import { LendingCard } from "@/components/lending/LendingCard";

// Bento card component with expand/collapse functionality
const BentoCard = ({ title, children, icon, defaultExpanded = false, isMain = false }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [fullscreen, setFullscreen] = useState(false);
  
  return (
    <Card 
      className={`
        overflow-hidden transition-all duration-300 
        ${isMain ? 'border-primary/50' : ''} 
        ${fullscreen ? 'fixed inset-4 z-50' : ''}
        h-full
      `}
    >
      <div 
        className={`p-4 cursor-pointer flex justify-between items-center ${isMain ? 'bg-primary/10' : ''}`}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-lg font-semibold">{title}</h2>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="h-8 w-8 p-0">
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
          {!isMain && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 p-0"
              onClick={(e) => {
                e.stopPropagation();
                setFullscreen(!fullscreen);
              }}
            >
              <Maximize className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      
      <div 
        className={`transition-all duration-300 ease-in-out ${
          expanded ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
        }`}
      >
        <div className="p-4">
          {children}
        </div>
      </div>
    </Card>
  );
};

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-4 py-3">
          <div className="flex flex-col items-center justify-center mb-2">
            <div className="flex items-center gap-2 justify-center">
              <h1 className="text-2xl font-bold">🐳 WhAiLe</h1>
            </div>
            <p className="text-sm text-muted-foreground">Your AI-Powered Crypto Wallet</p>
          </div>
          <div className="flex justify-between">
            <Button 
              onClick={() => navigate('/education')}
              variant="outline"
              className="gap-2"
              size="sm"
            >
              <GraduationCap className="h-4 w-4" />
              Education
            </Button>
            <Button 
              onClick={() => navigate('/deposit')}
              variant="outline"
              className="gap-2"
              size="sm"
            >
              <Wallet className="h-4 w-4" />
              Deposit
            </Button>
          </div>
        </div>
      </header>

      <main className="px-4 py-3">
        <div className="max-w-4xl mx-auto">
          {/* Bento Grid Layout */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 auto-rows-fr">
            {/* Portfolio Value (Occupies 2x2 space) - Keep as is */}
            <div className="col-span-2 row-span-2">
              <BentoCard 
                title="Portfolio Value" 
                icon={<Wallet className="h-5 w-5 text-primary" />} 
                defaultExpanded={true}
                isMain={true}
              >
                <PortfolioSummary />
              </BentoCard>
            </div>
            
            {/* Asset Distribution */}
            <div className="col-span-1 row-span-1">
              <BentoCard 
                title="Asset Distribution" 
                icon={<div className="h-5 w-5 flex items-center justify-center text-primary">📊</div>}
              >
                <AssetDistribution />
              </BentoCard>
            </div>
            
            {/* Personal Portfolio */}
            <div className="col-span-1 row-span-1">
              <BentoCard 
                title="My Portfolio" 
                icon={<div className="h-5 w-5 flex items-center justify-center text-primary">💼</div>}
              >
                <PersonalPortfolio />
              </BentoCard>
            </div>
            
            {/* Quick Trade */}
            <div className="col-span-1 row-span-1">
              <BentoCard 
                title="Quick Trade" 
                icon={<div className="h-5 w-5 flex items-center justify-center text-primary">📈</div>}
              >
                <QuickTrade />
              </BentoCard>
            </div>
            
            {/* Buy Crypto */}
            <div className="col-span-1 row-span-1">
              <BentoCard 
                title="Buy Crypto" 
                icon={<div className="h-5 w-5 flex items-center justify-center text-primary">💰</div>}
              >
                <BuyCrypto />
              </BentoCard>
            </div>
            
            {/* Staking */}
            <div className="col-span-1 row-span-1">
              <BentoCard 
                title="Staking" 
                icon={<div className="h-5 w-5 flex items-center justify-center text-primary">🔒</div>}
              >
                <StakingCard />
              </BentoCard>
            </div>
            
            {/* Lending */}
            <div className="col-span-1 row-span-1">
              <BentoCard 
                title="Lending" 
                icon={<div className="h-5 w-5 flex items-center justify-center text-primary">💸</div>}
              >
                <LendingCard />
              </BentoCard>
            </div>
            
            {/* Insurance */}
            <div className="col-span-1 row-span-1">
              <BentoCard 
                title="Insurance" 
                icon={<div className="h-5 w-5 flex items-center justify-center text-primary">🔰</div>}
              >
                <InsuranceOptions />
              </BentoCard>
            </div>
          </div>
        </div>
      </main>

      {/* Alfred AI - Keep as is */}
      <AIChat />
    </div>
  );
};

export default Index;

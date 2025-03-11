
import { useState } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, GraduationCap, ChevronDown, ChevronUp, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { StakingCard } from "@/components/staking/StakingCard";
import { LendingCard } from "@/components/lending/LendingCard";

// Bento Grid Card component with expand/collapse functionality
const BentoCard = ({ 
  title, 
  children, 
  icon, 
  className = "", 
  defaultExpanded = false, 
  isMain = false
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [fullscreen, setFullscreen] = useState(false);
  
  return (
    <Card 
      className={`overflow-hidden transition-all duration-300 relative ${
        isMain ? 'border-primary/50' : ''
      } ${fullscreen ? 'fixed inset-x-4 top-4 bottom-16 z-50' : className}`}
    >
      <div 
        className={`p-2 flex justify-between items-center ${isMain ? 'bg-primary/10' : ''}`}
      >
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setExpanded(!expanded)}>
          {icon}
          <h2 className="text-sm font-semibold">{title}</h2>
        </div>
        <div className="flex gap-1">
          {!fullscreen && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6 p-0" 
              onClick={() => setExpanded(!expanded)}
            >
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>
          )}
          {expanded && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-6 w-6 p-0" 
              onClick={() => setFullscreen(!fullscreen)}
            >
              {fullscreen ? <X className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
            </Button>
          )}
        </div>
      </div>
      
      <div 
        className={`transition-all duration-300 ease-in-out ${
          expanded || fullscreen ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
        }`}
      >
        <div className="p-2">
          {children}
        </div>
      </div>
    </Card>
  );
};

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="h-[calc(100vh-60px)] bg-background pb-16">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-2 py-2">
          <div className="flex flex-col items-center justify-center">
            <div className="flex items-center gap-1 justify-center">
              <h1 className="text-xl font-bold">🐳 WhAiLe</h1>
            </div>
            <p className="text-xs text-muted-foreground">AI-Powered Crypto Assistant</p>
          </div>
          <div className="flex justify-between mt-1">
            <Button 
              onClick={() => navigate('/education')}
              variant="outline"
              className="gap-1 text-xs"
              size="sm"
            >
              <GraduationCap className="h-3 w-3" />
              Learn
            </Button>
            <Button 
              onClick={() => navigate('/deposit')}
              variant="outline"
              className="gap-1 text-xs"
              size="sm"
            >
              <Wallet className="h-3 w-3" />
              Deposit
            </Button>
          </div>
        </div>
      </header>

      <main className="px-2 py-2">
        <div className="grid grid-cols-2 gap-2 auto-rows-min max-h-[calc(100vh-130px)]">
          {/* Main Portfolio Card - spans 2 columns */}
          <div className="col-span-2">
            <BentoCard 
              title="Portfolio Value" 
              icon={<Wallet className="h-4 w-4 text-primary" />} 
              defaultExpanded={true}
              isMain={true}
            >
              <PortfolioSummary />
            </BentoCard>
          </div>
          
          {/* Asset Distribution */}
          <BentoCard 
            title="Asset Distribution" 
            icon={<div className="h-4 w-4 flex items-center justify-center text-primary">📊</div>}
            className="col-span-1"
          >
            <AssetDistribution />
          </BentoCard>
          
          {/* My Portfolio */}
          <BentoCard 
            title="My Portfolio" 
            icon={<div className="h-4 w-4 flex items-center justify-center text-primary">💼</div>}
            className="col-span-1"
          >
            <PersonalPortfolio />
          </BentoCard>
          
          {/* Trading */}
          <BentoCard 
            title="Quick Trade" 
            icon={<div className="h-4 w-4 flex items-center justify-center text-primary">📈</div>}
            className="col-span-1"
          >
            <QuickTrade />
          </BentoCard>
          
          {/* Buy Crypto */}
          <BentoCard 
            title="Buy Crypto" 
            icon={<div className="h-4 w-4 flex items-center justify-center text-primary">💰</div>}
            className="col-span-1"
          >
            <BuyCrypto />
          </BentoCard>
          
          {/* Staking */}
          <BentoCard 
            title="Staking" 
            icon={<div className="h-4 w-4 flex items-center justify-center text-primary">🔒</div>}
            className="col-span-1"
          >
            <StakingCard />
          </BentoCard>
          
          {/* Lending */}
          <BentoCard 
            title="Lending" 
            icon={<div className="h-4 w-4 flex items-center justify-center text-primary">💸</div>}
            className="col-span-1"
          >
            <LendingCard />
          </BentoCard>
          
          {/* Insurance */}
          <BentoCard 
            title="Insurance" 
            icon={<div className="h-4 w-4 flex items-center justify-center text-primary">🔰</div>}
            className="col-span-2"
          >
            <InsuranceOptions />
          </BentoCard>
        </div>
      </main>

      {/* AI Chat always visible at bottom */}
      <AIChat />
    </div>
  );
};

export default Index;

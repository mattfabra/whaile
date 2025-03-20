
import { useState, useEffect } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, GraduationCap, ChevronDown, ChevronUp, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { StakingCard } from "@/components/staking/StakingCard";
import { LendingCard } from "@/components/lending/LendingCard";
import { UserProfile } from "@/components/user/UserProfile";
import { ProDashboard } from "@/components/pro/ProDashboard";

// Bento card component with expand/collapse functionality
const BentoCard = ({ title, children, icon, defaultExpanded = false, isMain = false }) => {
  // Load user data to check if in PRO mode
  const loadUserData = () => {
    try {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        return JSON.parse(savedData);
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    }
    return null;
  };
  
  const userData = loadUserData();
  const isProMode = userData?.proBulder || false;
  
  // If user is in PRO mode, ensure all cards are expanded by default
  const [expanded, setExpanded] = useState(isProMode || defaultExpanded);

  // Update expanded state when PRO mode changes
  useEffect(() => {
    if (isProMode) {
      setExpanded(true);
    }
  }, [isProMode]);
  
  return (
    <Card className={`mb-4 overflow-hidden transition-all duration-300 ${isMain ? 'border-primary/50' : ''}`}>
      <div 
        className={`p-4 cursor-pointer flex justify-between items-center ${isMain ? 'bg-primary/10' : ''}`}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="text-lg font-semibold">{title}</h2>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 p-0">
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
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
  
  // Get user data to check for PRO mode
  const loadUserData = () => {
    try {
      const savedData = localStorage.getItem('whAileUserData');
      if (savedData) {
        return JSON.parse(savedData);
      }
    } catch (error) {
      console.error("Error loading user data:", error);
    }
    return null;
  };
  
  const userData = loadUserData();
  const isProMode = userData?.proBulder || false;

  return (
    <div className="min-h-screen bg-background pb-20">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-4 py-3">
          <div className="flex flex-col items-center">
            <div className="flex items-center justify-between w-full">
              <div className="w-10"></div> {/* Spacer for alignment */}
              <div className="flex flex-col items-center">
                <h1 className="text-2xl font-bold text-center">🐳 WhAiLe</h1>
                <p className="text-xs text-muted-foreground text-center">Your AI-Powered Crypto Wallet</p>
              </div>
              <UserProfile />
            </div>
          </div>
          <div className="flex justify-center items-center gap-2 mt-3">
            <Button 
              onClick={() => navigate('/education')}
              variant="outline"
              className="gap-1 px-3 py-1"
              size="sm"
            >
              <GraduationCap className="h-4 w-4" />
              <span className="text-xs">Education</span>
            </Button>
            <Button 
              onClick={() => navigate('/community')}
              variant="outline"
              className="gap-1 px-3 py-1"
              size="sm"
            >
              <Users className="h-4 w-4" />
              <span className="text-xs">Community</span>
            </Button>
            <Button 
              onClick={() => navigate('/deposit')}
              variant="outline"
              className="gap-1 px-3 py-1"
              size="sm"
            >
              <Wallet className="h-4 w-4" />
              <span className="text-xs">Deposit</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="px-4 py-3">
        <div className="max-w-md mx-auto">
          {/* Main Portfolio Card (Always expanded by default) */}
          <BentoCard 
            title="Portfolio Value" 
            icon={<Wallet className="h-5 w-5 text-primary" />} 
            defaultExpanded={true}
            isMain={true}
          >
            <PortfolioSummary />
          </BentoCard>
          
          {/* PRO Dashboard Section */}
          {isProMode && (
            <BentoCard 
              title="PRO Dashboard" 
              icon={<div className="h-5 w-5 flex items-center justify-center text-primary">🦈</div>}
              defaultExpanded={true}
            >
              <ProDashboard />
            </BentoCard>
          )}
          
          {/* Asset Distribution */}
          <BentoCard 
            title="Asset Distribution" 
            icon={<div className="h-5 w-5 flex items-center justify-center text-primary">📊</div>}
            defaultExpanded={isProMode}
          >
            <AssetDistribution />
          </BentoCard>
          
          {/* Personal Portfolio */}
          <BentoCard 
            title="My Portfolio" 
            icon={<div className="h-5 w-5 flex items-center justify-center text-primary">💼</div>}
            defaultExpanded={isProMode}
          >
            <PersonalPortfolio />
          </BentoCard>
          
          {/* Trading */}
          <BentoCard 
            title="Quick Trade" 
            icon={<div className="h-5 w-5 flex items-center justify-center text-primary">📈</div>}
            defaultExpanded={isProMode}
          >
            <QuickTrade />
          </BentoCard>
          
          {/* Buy Crypto */}
          <BentoCard 
            title="Buy Crypto" 
            icon={<div className="h-5 w-5 flex items-center justify-center text-primary">💰</div>}
            defaultExpanded={isProMode}
          >
            <BuyCrypto />
          </BentoCard>
          
          {/* Staking */}
          <BentoCard 
            title="Staking" 
            icon={<div className="h-5 w-5 flex items-center justify-center text-primary">🔒</div>}
            defaultExpanded={isProMode}
          >
            <StakingCard />
          </BentoCard>
          
          {/* Lending */}
          <BentoCard 
            title="Lending" 
            icon={<div className="h-5 w-5 flex items-center justify-center text-primary">💸</div>}
            defaultExpanded={isProMode}
          >
            <LendingCard />
          </BentoCard>
          
          {/* Insurance */}
          <BentoCard 
            title="Insurance" 
            icon={<div className="h-5 w-5 flex items-center justify-center text-primary">🔰</div>}
            defaultExpanded={isProMode}
          >
            <InsuranceOptions />
          </BentoCard>
        </div>
      </main>

      <AIChat />
    </div>
  );
};

export default Index;

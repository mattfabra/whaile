
import { useState, useEffect } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, GraduationCap, ChevronDown, ChevronUp, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { ProDashboard } from "@/components/pro/ProDashboard";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { StakingCard } from "@/components/staking/StakingCard";
import { LendingCard } from "@/components/lending/LendingCard";
import { UserProfile } from "@/components/user/UserProfile";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

// Header component with navigation buttons
const Header = () => {
  const navigate = useNavigate();
  
  return (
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
  );
};

// Feature Carousel component
const FeatureCarousel = () => {
  const features = [
    { id: "quicktrade", title: "Quick Trade 💰", component: <QuickTrade /> },
    { id: "buycrypto", title: "Buy Crypto 💸", component: <BuyCrypto /> },
    { id: "staking", title: "Staking 🔒", component: <StakingCard /> },
    { id: "lending", title: "Lending 💸", component: <LendingCard /> },
    { id: "insurance", title: "Insurance 🔰", component: <InsuranceOptions /> },
  ];
  
  const [expandedFeature, setExpandedFeature] = useState(null);
  
  const handleFeatureClick = (featureId) => {
    if (expandedFeature === featureId) {
      setExpandedFeature(null);
    } else {
      setExpandedFeature(featureId);
    }
  };
  
  return (
    <div className="mb-6">
      <h2 className="text-lg font-semibold mb-3 px-1">Features</h2>
      <Carousel className="w-full">
        <CarouselContent>
          {features.map((feature) => (
            <CarouselItem key={feature.id} className="basis-4/5 sm:basis-1/2 md:basis-1/3 lg:basis-1/4">
              <div 
                className="p-1"
                onClick={() => handleFeatureClick(feature.id)}
              >
                <Card className={`rounded-xl overflow-hidden transition-all duration-300 ease-in-out cursor-pointer hover:border-primary/50 ${expandedFeature === feature.id ? 'border-primary' : ''}`}>
                  <div className="p-3 bg-muted/10 font-medium">
                    {feature.title}
                  </div>
                  <div className={`transition-all duration-300 ease-in-out ${
                    expandedFeature === feature.id ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0 overflow-hidden'
                  }`}>
                    <div className="p-4">
                      {feature.component}
                    </div>
                  </div>
                </Card>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <div className="flex justify-center gap-2 mt-2">
          <CarouselPrevious className="static transform-none mx-0 bg-background border h-8 w-8" />
          <CarouselNext className="static transform-none mx-0 bg-background border h-8 w-8" />
        </div>
      </Carousel>
    </div>
  );
};

// Main Bento component for Portfolio Value and Personal Portfolio
const MainBento = () => {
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
  
  return (
    <>
      {/* Portfolio Value - Main Widget */}
      <div className="mb-4">
        <Card className="overflow-hidden border-primary/20 shadow-md">
          <div className="p-4">
            <PortfolioSummary />
          </div>
        </Card>
      </div>
      
      {/* Personal Portfolio - Secondary Widget */}
      <div className="mb-6">
        <Card className="overflow-hidden shadow-sm">
          <div className="p-4">
            <PersonalPortfolio />
          </div>
        </Card>
      </div>
      
      {/* PRO Dashboard Section - Only for PRO users */}
      {isProMode && (
        <div className="mb-6">
          <Card className="overflow-hidden shadow-sm border-primary/20">
            <div className="px-4 py-3 bg-muted/10 font-semibold flex items-center gap-2">
              <div className="h-5 w-5 flex items-center justify-center text-primary">🦈</div>
              PRO Dashboard
            </div>
            <div className="p-4">
              <ProDashboard />
            </div>
          </Card>
        </div>
      )}
      
      {/* Asset Distribution Widget */}
      <div className="mb-6">
        <Card className="overflow-hidden shadow-sm">
          <div className="px-4 py-3 bg-muted/10 font-semibold flex items-center gap-2">
            <div className="h-5 w-5 flex items-center justify-center text-primary">📊</div>
            Asset Distribution
          </div>
          <div className="p-4">
            <AssetDistribution />
          </div>
        </Card>
      </div>
    </>
  );
};

const Index = () => {
  const navigate = useNavigate();
  
  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="px-4 py-6">
        <div className="max-w-md mx-auto">
          <MainBento />
          <FeatureCarousel />
        </div>
      </main>

      {/* Alfred AI - Fixed at the bottom */}
      <AIChat />
    </div>
  );
};

export default Index;


import { useState, useEffect } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, GraduationCap, Users, ChevronRight } from "lucide-react";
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
} from "@/components/ui/carousel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { globalEvents } from "@/lib/events";

const Header = () => {
  const navigate = useNavigate();
  
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="px-4 py-3">
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-between w-full">
            <div className="w-10"></div>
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

const FeatureCarousel = () => {
  const features = [
    { 
      id: "quicktrade", 
      title: "Quick Trade 💰", 
      description: "Trade crypto instantly with minimal steps",
      component: <QuickTrade /> 
    },
    { 
      id: "trendscrypto", 
      title: "Crypto Trends 📈", 
      description: "Discover and invest in trending cryptocurrencies",
      component: <BuyCrypto /> 
    },
    { 
      id: "staking", 
      title: "Staking 🔒", 
      description: "Earn passive income by staking your assets",
      component: <StakingCard /> 
    },
    { 
      id: "lending", 
      title: "Lending 💸", 
      description: "Lend your crypto and earn interest",
      component: <LendingCard /> 
    },
    { 
      id: "insurance", 
      title: "Insurance 🔰", 
      description: "Protect your digital assets with insurance",
      component: <InsuranceOptions /> 
    },
    { 
      id: "assets", 
      title: "Asset Distribution 📊", 
      description: "Visualize how your portfolio is allocated",
      component: <AssetDistribution /> 
    },
  ];
  
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState(null);
  
  const handleFeatureClick = (feature) => {
    setSelectedFeature(feature);
    setOpenDialog(true);
    
    globalEvents.emit('expandAlfred');
  };
  
  return (
    <div className="mb-6 relative">
      <Card className="rounded-xl overflow-hidden h-[180px]">
        <Carousel className="w-full h-full" opts={{ align: "center" }}>
          <CarouselContent>
            {features.map((feature) => (
              <CarouselItem key={feature.id} className="h-full">
                <div className="p-1 h-full">
                  <div 
                    className="h-full rounded-lg overflow-hidden flex flex-col cursor-pointer border border-transparent hover:border-primary/50 transition-all"
                    onClick={() => handleFeatureClick(feature)}
                  >
                    <div className="p-3 bg-muted/10 font-medium text-center">
                      {feature.title}
                    </div>
                    <div className="p-3 flex-1 flex flex-col items-center justify-center">
                      <p className="text-sm text-center text-muted-foreground mb-2">
                        {feature.description}
                      </p>
                      <span className="text-xs text-primary">Tap to expand</span>
                    </div>
                  </div>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </Card>
      
      <div className="absolute bottom-[-24px] right-0 flex items-center text-xs text-muted-foreground">
        <span>Deslize para ver mais</span>
        <ChevronRight className="h-4 w-4 ml-1" />
      </div>

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-y-auto pb-24">
          <DialogHeader>
            <DialogTitle>{selectedFeature?.title || ""}</DialogTitle>
            <DialogDescription>
              {selectedFeature?.description || "Explore this feature"}
            </DialogDescription>
          </DialogHeader>
          <div>
            {selectedFeature?.component}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const MainBento = () => {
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
      <div className="grid grid-cols-1 gap-3 mb-4">
        <Card className="overflow-hidden border-primary/20 p-3">
          <PortfolioSummary />
        </Card>
        
        <Card className="overflow-hidden p-3">
          <PersonalPortfolio />
        </Card>
      </div>
      
      {isProMode && (
        <div className="mb-4">
          <Card className="overflow-hidden border-primary/20">
            <div className="px-4 py-2 bg-muted/10 font-semibold flex items-center gap-2">
              <div className="h-5 w-5 flex items-center justify-center text-primary">🦈</div>
              PRO Dashboard
            </div>
            <div className="p-3">
              <ProDashboard />
            </div>
          </Card>
        </div>
      )}
    </>
  );
};

const Index = () => {
  const navigate = useNavigate();
  
  return (
    <div className="min-h-screen bg-background pb-20">
      <Header />

      <main className="px-4 py-4">
        <div className="max-w-md mx-auto">
          <MainBento />
          <FeatureCarousel />
        </div>
      </main>

      <AIChat />
    </div>
  );
};

export default Index;

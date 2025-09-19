import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { ChevronRight } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { CryptoMarket } from "@/components/trading/crypto-market/CryptoMarket";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { StakingCard } from "@/components/staking/StakingCard";
import { LendingDialog } from "@/components/lending/LendingDialog";

type FeatureItem = {
  id: string;
  title: string;
  description: string;
  component?: React.ReactNode;
  customDialog?: React.ReactNode;
  redirectPath?: string;
};

// Store active carousel item in sessionStorage
const CAROUSEL_POSITION_KEY = "whAile_carousel_position";

export interface FeatureCarouselProps {
  onShowInsurance?: () => void;
}

export const FeatureCarousel = ({ onShowInsurance }: FeatureCarouselProps) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<FeatureItem | null>(null);
  // Add state for carousel position
  const [activeFeatureIndex, setActiveFeatureIndex] = useState<number>(() => {
    // Try to restore previous position from sessionStorage
    const savedPosition = sessionStorage.getItem(CAROUSEL_POSITION_KEY);
    return savedPosition ? parseInt(savedPosition, 10) : 0;
  });
  
  const features: FeatureItem[] = [
    { 
      id: "quicktrade", 
      title: "Quick Trade 💰", 
      description: "Trade crypto instantly with minimal steps",
      component: <QuickTrade /> 
    },
    { 
      id: "trendscrypto", 
      title: "Crypto Market 📈", 
      description: "Pesquise e analise criptomoedas do mercado",
      component: <CryptoMarket /> 
    },
    { 
      id: "staking", 
      title: "Staking 🔒", 
      description: "Faça staking dos seus ativos crypto e ganhe até 12.8% APY com nossa plataforma segura",
      component: <StakingCard isInDialog={true} /> 
    },
    { 
      id: "lending", 
      title: "Empréstimos e Financiamentos 💸", 
      description: "Empreste seus ativos para ganhar juros ou faça empréstimos usando colateral",
      customDialog: <LendingDialog />
    },
    { 
      id: "insurance", 
      title: "Insurance 🛡️", 
      description: "Proteja seus ativos com seguro blockchain e opções de cobertura P2P"
    },
    { 
      id: "web3", 
      title: "Web3 Dashboard 🌐", 
      description: "Multi-chain wallet management and Web3 operations",
      redirectPath: "/web3"
    }
  ];
  
  // Check for openTrends and openCryptoMarket parameters and auto-open modals
  useEffect(() => {
    const openTrends = searchParams.get('openTrends');
    const openCryptoMarket = searchParams.get('openCryptoMarket');
    
    if (openTrends === 'true') {
      // Find CryptoTrends feature (index 1)
      const cryptoTrendsFeature = features.find(f => f.id === "trendscrypto");
      if (cryptoTrendsFeature) {
        setSelectedFeature(cryptoTrendsFeature);
        setActiveFeatureIndex(1); // Set carousel to CryptoTrends position
        setOpenDialog(true);
        
        // Clean up the URL parameter
        searchParams.delete('openTrends');
        setSearchParams(searchParams, { replace: true });
      }
    }
    
    if (openCryptoMarket === 'true') {
      // Find CryptoMarket feature (index 1)
      const cryptoMarketFeature = features.find(f => f.id === "trendscrypto");
      if (cryptoMarketFeature) {
        setSelectedFeature(cryptoMarketFeature);
        setActiveFeatureIndex(1); // Set carousel to CryptoMarket position
        setOpenDialog(true);
        
        // Clean up the URL parameter
        searchParams.delete('openCryptoMarket');
        setSearchParams(searchParams, { replace: true });
      }
    }
  }, [searchParams, setSearchParams, features]);
  
  // Save position to sessionStorage whenever it changes
  useEffect(() => {
    sessionStorage.setItem(CAROUSEL_POSITION_KEY, activeFeatureIndex.toString());
  }, [activeFeatureIndex]);
  
  const handleFeatureClick = (feature: FeatureItem, index: number) => {
    // Save the current carousel position
    setActiveFeatureIndex(index);
    
    if (feature.redirectPath) {
      navigate(feature.redirectPath);
    } else if (feature.id === "insurance") {
      // For insurance, use the parent callback instead of local dialog
      if (onShowInsurance) {
        console.log("Calling onShowInsurance from FeatureCarousel");
        onShowInsurance();
      }
    } else if (feature.customDialog) {
      // For other custom dialogs like LendingDialog
      setSelectedFeature(feature);
      setOpenDialog(true);
    } else {
      setSelectedFeature(feature);
      setOpenDialog(true);
    }
  };
  
  return (
    <div className="mb-6 relative">
      <Card className="rounded-xl overflow-hidden h-[180px]">
        <Carousel 
          className="w-full h-full" 
          opts={{ 
            align: "center",
            startIndex: activeFeatureIndex, // Set initial position
          }}
          onSelect={(index) => {
            // Update the active index when carousel changes
            setActiveFeatureIndex(index);
          }}
        >
          <CarouselContent>
            {features.map((feature, index) => (
              <CarouselItem key={feature.id} className="h-full">
                <div className="p-1 h-full">
                  <div 
                    className="h-full rounded-lg overflow-hidden flex flex-col cursor-pointer border border-transparent hover:border-primary/50 transition-all"
                    onClick={() => handleFeatureClick(feature, index)}
                  >
                    <div className="p-3 bg-muted/10 font-medium text-center">
                      {feature.title}
                    </div>
                    <div className="p-3 flex-1 flex flex-col items-center justify-center">
                      <p className="text-sm text-center text-muted-foreground mb-2">
                        {feature.description}
                      </p>
                      <span className="text-xs text-primary">
                        {feature.redirectPath ? "Clique para acessar" : "Tap to expand"}
                      </span>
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
      
      {/* Only render dialog for non-insurance features */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        {selectedFeature?.customDialog ? (
          // Render the custom dialog component directly
          selectedFeature.customDialog
        ) : (
          <DialogContent className="sm:max-w-[425px] max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedFeature?.title}</DialogTitle>
              <DialogDescription>
                {selectedFeature?.description}
              </DialogDescription>
            </DialogHeader>
            <div>
              {selectedFeature?.component}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
};

import React, { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { ChevronRight } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { useNavigate, useSearchParams } from "react-router-dom";

type FeatureItem = {
  id: string;
  title: string;
  description: string;
  redirectPath: string;
};

// Store active carousel item in sessionStorage
const CAROUSEL_POSITION_KEY = "whAile_carousel_position";

export interface FeatureCarouselProps {
  onShowInsurance?: () => void;
}

export const FeatureCarousel = ({ onShowInsurance }: FeatureCarouselProps) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeFeatureIndex, setActiveFeatureIndex] = useState<number>(() => {
    const savedPosition = sessionStorage.getItem(CAROUSEL_POSITION_KEY);
    return savedPosition ? parseInt(savedPosition, 10) : 0;
  });
  
  const features: FeatureItem[] = [
    { 
      id: "trade", 
      title: "Trade 💱", 
      description: "Swap tokens, add liquidity, and explore markets",
      redirectPath: "/trade"
    },
    { 
      id: "market", 
      title: "Crypto Market 📈", 
      description: "Real-time market analysis and price charts",
      redirectPath: "/trade?tab=market"
    },
    { 
      id: "earn", 
      title: "Earn 🌾", 
      description: "Staking e Farming com até 50% APY",
      redirectPath: "/earn"
    },
    { 
      id: "borrow", 
      title: "Borrow 💸", 
      description: "Empreste ou tome empréstimos usando colateral",
      redirectPath: "/lending"
    },
    { 
      id: "insurance", 
      title: "Insurance 🛡️", 
      description: "Proteção P2P em blockchain contra falhas e eventos",
      redirectPath: "/defi-insurance"
    }
  ];
  
  // Handle legacy URL params for backwards compatibility
  useEffect(() => {
    const openTrends = searchParams.get('openTrends');
    const openCryptoMarket = searchParams.get('openCryptoMarket');
    
    if (openTrends === 'true' || openCryptoMarket === 'true') {
      searchParams.delete('openTrends');
      searchParams.delete('openCryptoMarket');
      setSearchParams(searchParams, { replace: true });
      navigate('/trade?tab=market');
    }
  }, [searchParams, setSearchParams, navigate]);
  
  // Save position to sessionStorage whenever it changes
  useEffect(() => {
    sessionStorage.setItem(CAROUSEL_POSITION_KEY, activeFeatureIndex.toString());
  }, [activeFeatureIndex]);
  
  const handleFeatureClick = (feature: FeatureItem, index: number) => {
    setActiveFeatureIndex(index);
    navigate(feature.redirectPath);
  };
  
  return (
    <div className="mb-6 relative">
      <Card className="rounded-xl overflow-hidden h-[180px]">
        <Carousel 
          className="w-full h-full" 
          opts={{ 
            align: "center",
            startIndex: activeFeatureIndex,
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
                        Clique para acessar →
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
    </div>
  );
};

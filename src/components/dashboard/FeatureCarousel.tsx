
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { ChevronRight, Coins, ArrowRight } from "lucide-react";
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
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { LendingCard } from "@/components/lending/LendingCard";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { Link, useNavigate } from "react-router-dom";
import { StakingCard } from "@/components/staking/StakingCard";

type FeatureItem = {
  id: string;
  title: string;
  description: string;
  component?: React.ReactNode;
  redirectPath?: string;
};

export const FeatureCarousel = () => {
  const navigate = useNavigate();
  const features: FeatureItem[] = [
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
      description: "Faça staking dos seus ativos crypto e ganhe até 12.8% APY com nossa plataforma segura",
      component: <StakingCard isInDialog={true} /> 
    },
    { 
      id: "lending", 
      title: "Empréstimos e Financiamentos 💸", 
      description: "Empreste seus ativos para ganhar juros ou faça empréstimos usando colateral",
      component: <LendingCard /> 
    },
    { 
      id: "insurance", 
      title: "Insurance 🔰", 
      description: "Protect your digital assets with blockchain-based coverage",
      component: <InsuranceOptions /> 
    },
  ];
  
  const handleFeatureClick = (feature: FeatureItem) => {
    if (feature.redirectPath) {
      navigate(feature.redirectPath);
    }
    // Removed the dialog opening logic that was added unnecessarily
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
      
      {/* Removed the entire Dialog component that was added unnecessarily */}
    </div>
  );
};

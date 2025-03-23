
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
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { StakingCard } from "@/components/staking/StakingCard";
import { LendingCard } from "@/components/lending/LendingCard";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { Link } from "react-router-dom";

type FeatureItem = {
  id: string;
  title: string;
  description: string;
  component: React.ReactNode;
};

export const FeatureCarousel = () => {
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
      component: (
        <div className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4 border border-border">
            <div className="flex items-center gap-3 mb-2">
              <Coins className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Ganhe Renda Passiva</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Faça staking dos seus ativos crypto e ganhe até 12.8% APY com nossa plataforma segura.
            </p>
            <Link to="/staking">
              <Button variant="outline" className="w-full">
                Começar Staking <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>
        </div>
      ) 
    },
    { 
      id: "lending", 
      title: "Lending & Borrowing 💸", 
      description: "Lend your crypto to earn interest or borrow assets using collateral",
      component: <LendingCard /> 
    },
    { 
      id: "insurance", 
      title: "Insurance 🔰", 
      description: "Protect your digital assets with blockchain-based coverage",
      component: <InsuranceOptions /> 
    },
  ];
  
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<FeatureItem | null>(null);
  
  const handleFeatureClick = (feature: FeatureItem) => {
    setSelectedFeature(feature);
    setOpenDialog(true);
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
          </DialogHeader>
          <div>
            {selectedFeature?.component}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

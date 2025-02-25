import { AIChat } from "@/components/chat/AIChat";
import { AssetDistribution } from "@/components/portfolio/AssetDistribution";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";
import { QuickTrade } from "@/components/trading/QuickTrade";
import { PersonalPortfolio } from "@/components/portfolio/PersonalPortfolio";
import { BuyCrypto } from "@/components/trading/BuyCrypto";
import { InsuranceOptions } from "@/components/insurance/InsuranceOptions";
import { Button } from "@/components/ui/button";
import { Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DndContext, closestCenter, DragEndEvent } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { useState } from "react";
import { DraggableSection } from "@/components/layout/DraggableSection";
import { StakingCard } from "@/components/staking/StakingCard";
import { LendingCard } from "@/components/lending/LendingCard";

const Index = () => {
  const navigate = useNavigate();
  const [sections, setSections] = useState([
    { id: "portfolio", component: <PortfolioSummary /> },
    { id: "distribution", component: <AssetDistribution /> },
    { id: "quickTrade", component: <QuickTrade /> },
    { id: "staking", component: <StakingCard /> },
    { id: "lending", component: <LendingCard /> },
    { id: "buyCrypto", component: <BuyCrypto /> },
    { id: "personalPortfolio", component: <PersonalPortfolio /> },
    { id: "insurance", component: <InsuranceOptions /> },
  ]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setSections((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-3">
          <div className="flex flex-col items-center justify-center mb-2">
            <div className="flex items-center gap-2 justify-center">
              <h1 className="text-2xl md:text-3xl font-bold">🐳 WhAiLe</h1>
            </div>
            <p className="text-sm text-muted-foreground">Your AI-Powered Crypto Assistant</p>
          </div>
          <div className="flex justify-end">
            <Button 
              onClick={() => navigate('/deposit')}
              className="gap-2"
              size="sm"
            >
              <Wallet className="h-4 w-4" />
              Deposit
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-6">
              <SortableContext items={sections.map(s => s.id)} strategy={verticalListSortingStrategy}>
                {sections.map((section) => (
                  <DraggableSection key={section.id} id={section.id}>
                    {section.component}
                  </DraggableSection>
                ))}
              </SortableContext>
            </div>
          </div>
        </DndContext>
      </main>

      {/* Fixed AI Chat */}
      <AIChat />
    </div>
  );
};

export default Index;


import { useState } from "react";
import { AIChat } from "@/components/chat/AIChat";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Wallet, 
  GraduationCap, 
  ChevronDown, 
  ChevronUp, 
  ArrowUpDown, 
  Coins, 
  Clock, 
  BarChart3,
  RefreshCw
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { PortfolioSummary } from "@/components/portfolio/PortfolioSummary";

// Bento card component with expand/collapse functionality
const BentoCard = ({ 
  title, 
  children, 
  icon, 
  isExpanded = false, 
  isMain = false, 
  heightClass = "h-[120px]",
  className = ""
}) => {
  const [expanded, setExpanded] = useState(isExpanded);
  
  return (
    <Card 
      className={`overflow-hidden transition-all duration-300 h-full ${
        isMain ? 'border-primary/20 bg-gradient-to-b from-primary/5 to-background' : 'bg-card/90'
      } ${className}`}
    >
      <div 
        className={`px-3 py-2 cursor-pointer flex justify-between items-center 
        ${isMain ? 'border-b border-primary/10' : 'border-b border-border/40'}`}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-1">
          {icon}
          <h2 className="text-sm font-medium">{title}</h2>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6 p-0">
          {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </Button>
      </div>
      
      <div 
        className={`transition-all duration-300 ease-in-out ${
          expanded ? 'opacity-100' : 'opacity-0 hidden'
        }`}
      >
        <div className="p-3">
          {children}
        </div>
      </div>
      
      {!expanded && (
        <div className={`${heightClass} p-3 flex items-center justify-center`}>
          {typeof children === 'function' ? children({ collapsed: true }) : children}
        </div>
      )}
    </Card>
  );
};

// Compact widget components for the Bento grid
const QuickTradeWidget = () => (
  <div className="flex flex-col items-center justify-center h-full">
    <div className="flex space-x-1 mb-2">
      <Button size="sm" variant="outline" className="h-8 px-2 text-xs">Buy</Button>
      <Button size="sm" variant="outline" className="h-8 px-2 text-xs">Sell</Button>
      <Button size="sm" variant="outline" className="h-8 px-2 text-xs">Swap</Button>
    </div>
    <div className="text-xs text-muted-foreground">Quick Trade</div>
  </div>
);

const StakingWidget = () => (
  <div className="flex flex-col items-center justify-center h-full">
    <div className="text-lg font-bold text-primary">6.8%</div>
    <div className="text-xs text-muted-foreground">Avg APY</div>
    <div className="mt-1 text-xs">$3,240 staked</div>
  </div>
);

const MarketWidget = () => (
  <div className="flex flex-col items-center justify-center h-full">
    <div className="grid grid-cols-2 gap-2 w-full">
      <div className="text-center">
        <div className="text-xs font-medium">BTC</div>
        <div className="text-xs text-success">+2.4%</div>
      </div>
      <div className="text-center">
        <div className="text-xs font-medium">ETH</div>
        <div className="text-xs text-destructive">-1.2%</div>
      </div>
    </div>
  </div>
);

const RecentTransactionsWidget = () => (
  <div className="flex flex-col items-center justify-center h-full">
    <div className="text-xs text-muted-foreground mb-1">Last Transaction</div>
    <div className="text-xs font-medium">Bought 0.05 BTC</div>
    <div className="text-xs text-muted-foreground">10 min ago</div>
  </div>
);

const Index = () => {
  const navigate = useNavigate();
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const handleRefresh = () => {
    setLastUpdated(new Date());
  };

  return (
    <div className="min-h-screen bg-background pb-16">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="px-4 py-2">
          <div className="flex flex-col items-center justify-center">
            <div className="flex items-center gap-2 justify-center">
              <h1 className="text-xl font-bold">🐳 WhAiLe</h1>
            </div>
            <div className="flex items-center justify-between w-full mt-1">
              <Button 
                onClick={() => navigate('/education')}
                variant="ghost"
                className="gap-1 text-xs h-8 px-2"
                size="sm"
              >
                <GraduationCap className="h-3 w-3" />
                Learn
              </Button>
              
              <div className="text-xs text-muted-foreground flex items-center">
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleRefresh}>
                  <RefreshCw className="h-3 w-3" />
                </Button>
              </div>
              
              <Button 
                onClick={() => navigate('/deposit')}
                variant="ghost"
                className="gap-1 text-xs h-8 px-2"
                size="sm"
              >
                <Wallet className="h-3 w-3" />
                Deposit
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="px-3 py-2">
        {/* Bento Grid Layout */}
        <div className="grid grid-cols-12 gap-2 max-w-md mx-auto">
          {/* Main Portfolio Card (Spans full width) */}
          <div className="col-span-12">
            <BentoCard 
              title="Portfolio Value" 
              icon={<Wallet className="h-4 w-4 text-primary" />} 
              isExpanded={false}
              isMain={true}
              heightClass="h-[140px]"
            >
              {({ collapsed }) => collapsed ? (
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">$71,000.00</div>
                  <div className="text-success text-xs">+5.3% (24h)</div>
                  <div className="mt-2 w-full h-8 opacity-60">
                    <svg viewBox="0 0 100 20" className="w-full h-full">
                      <path
                        d="M0,10 Q30,5 50,10 T100,10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        className="text-primary"
                      />
                    </svg>
                  </div>
                </div>
              ) : (
                <PortfolioSummary />
              )}
            </BentoCard>
          </div>
          
          {/* Quick Trade - Spans 6 columns */}
          <div className="col-span-6">
            <BentoCard 
              title="Quick Trade" 
              icon={<ArrowUpDown className="h-4 w-4 text-primary" />} 
              heightClass="h-[100px]"
            >
              <QuickTradeWidget />
            </BentoCard>
          </div>
          
          {/* Staking - Spans 6 columns */}
          <div className="col-span-6">
            <BentoCard 
              title="Staking" 
              icon={<Coins className="h-4 w-4 text-primary" />} 
              heightClass="h-[100px]"
            >
              <StakingWidget />
            </BentoCard>
          </div>
          
          {/* Market Overview - Spans 6 columns */}
          <div className="col-span-6">
            <BentoCard 
              title="Market" 
              icon={<BarChart3 className="h-4 w-4 text-primary" />} 
              heightClass="h-[100px]"
            >
              <MarketWidget />
            </BentoCard>
          </div>
          
          {/* Recent Transactions - Spans 6 columns */}
          <div className="col-span-6">
            <BentoCard 
              title="Transactions" 
              icon={<Clock className="h-4 w-4 text-primary" />} 
              heightClass="h-[100px]"
            >
              <RecentTransactionsWidget />
            </BentoCard>
          </div>
        </div>
      </main>

      <AIChat />
    </div>
  );
};

export default Index;

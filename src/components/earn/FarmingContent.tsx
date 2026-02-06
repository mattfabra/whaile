import { YieldFarmingCard } from "@/components/mining/YieldFarmingCard";
import { useYieldFarming } from "@/hooks/useYieldFarming";
import { Card } from "@/components/ui/card";
import { Sprout, TrendingUp, DollarSign, AlertTriangle, Link as LinkIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { Badge } from "@/components/ui/badge";

export default function FarmingContent() {
  const { pools, isLoading, contractDeployed } = useYieldFarming();
  const navigate = useNavigate();

  const totalTVL = pools.reduce((sum, pool) => sum + pool.tvl, 0);
  const avgAPY = pools.length > 0 
    ? pools.reduce((sum, pool) => sum + pool.apy, 0) / pools.length 
    : 0;

  // Show loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[400px]" />
          ))}
        </div>
      </div>
    );
  }

  // Show "no pools" or "contract not deployed" state
  if (!contractDeployed || pools.length === 0) {
    return (
      <Card className="p-8 text-center">
        <AlertTriangle className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
        <h3 className="text-xl font-bold mb-2">Farming em Preparação</h3>
        <p className="text-muted-foreground mb-4">
          {!contractDeployed 
            ? "O contrato LiquidityMining está deployado, mas ainda não há pools configurados."
            : "Nenhum pool de farming disponível no momento."
          }
          <br />
          Por enquanto, você pode usar o Staking para ganhar rewards com WHAI.
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <Button onClick={() => navigate('/earn?tab=staking')}>
            Ir para Staking
          </Button>
          <Button variant="outline" asChild>
            <a 
              href="https://sepolia.etherscan.io/address/0x0621034418586565a1029d81766bc1f59a995b60" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-2"
            >
              <LinkIcon className="h-4 w-4" />
              Ver Contrato
            </a>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* On-Chain Status Badge */}
      <div className="flex justify-end">
        <Badge variant="default" className="flex items-center gap-1">
          <LinkIcon className="h-3 w-3" />
          On-Chain (Sepolia)
        </Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <DollarSign className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Total TVL</p>
              <p className="text-2xl font-bold">
                ${totalTVL.toLocaleString()}
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-success/10 rounded-lg">
              <TrendingUp className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Average APY</p>
              <p className="text-2xl font-bold text-success">
                {avgAPY.toFixed(1)}%
              </p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Sprout className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Active Pools</p>
              <p className="text-2xl font-bold">{pools.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Pools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {pools.map((pool) => (
          <YieldFarmingCard key={pool.id} pool={pool} />
        ))}
      </div>
    </div>
  );
}

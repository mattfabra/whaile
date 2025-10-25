import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, TrendingUp, Droplets } from "lucide-react";
import { LiquidityPool, LiquidityPosition } from "@/types/contracts";
import { dexService } from "@/services/contracts/dexService";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { AddLiquidityDialog } from "./dialogs/AddLiquidityDialog";
import { RemoveLiquidityDialog } from "./dialogs/RemoveLiquidityDialog";
import { CreatePoolDialog } from "./dialogs/CreatePoolDialog";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const LiquidityPools: React.FC = () => {
  const [pools, setPools] = useState<LiquidityPool[]>([]);
  const [userPositions, setUserPositions] = useState<LiquidityPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [addLiquidityOpen, setAddLiquidityOpen] = useState(false);
  const [removeLiquidityOpen, setRemoveLiquidityOpen] = useState(false);
  const [createPoolOpen, setCreatePoolOpen] = useState(false);
  const [selectedPool, setSelectedPool] = useState<LiquidityPool | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const userAddress = user?.id || '';
      
      const [poolsData, positionsData] = await Promise.all([
        dexService.getAllPools(),
        dexService.getUserLiquidityPositions(userAddress)
      ]);
      setPools(poolsData);
      setUserPositions(positionsData);
    } catch (error) {
      console.error("Failed to load liquidity data:", error);
      toast.error("Failed to load liquidity data");
    } finally {
      setLoading(false);
    }
  };

  const handleAddLiquidity = (pool: LiquidityPool) => {
    setSelectedPool(pool);
    setAddLiquidityOpen(true);
  };

  const handleRemoveLiquidity = (pool: LiquidityPool) => {
    setSelectedPool(pool);
    setRemoveLiquidityOpen(true);
  };

  const onLiquidityAdded = () => {
    setAddLiquidityOpen(false);
    loadData();
    toast.success("Liquidity added successfully!");
  };

  const onLiquidityRemoved = () => {
    setRemoveLiquidityOpen(false);
    loadData();
    toast.success("Liquidity removed successfully!");
  };

  const onPoolCreated = () => {
    setCreatePoolOpen(false);
    loadData();
    toast.success("Pool created successfully!");
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-6 bg-muted rounded mb-4"></div>
              <div className="space-y-2">
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-4 bg-muted rounded w-1/2"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Create Pool Button */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold">Liquidity Pools</h3>
          <p className="text-sm text-muted-foreground">
            Add liquidity to earn fees or create new pools
          </p>
        </div>
        <Button onClick={() => setCreatePoolOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Pool
        </Button>
      </div>

      <Tabs defaultValue="all-pools" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="all-pools" className="text-xs md:text-sm">
            <span className="truncate">All Pools</span>
          </TabsTrigger>
          <TabsTrigger value="my-positions" className="text-xs md:text-sm">
            <span className="truncate">My Positions</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all-pools" className="space-y-4">
          <div className="grid gap-4">
            {pools.map((pool) => (
              <Card key={pool.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-1">
                        <span className="text-lg font-bold">{pool.token0.symbol}</span>
                        <span className="text-muted-foreground">/</span>
                        <span className="text-lg font-bold">{pool.token1.symbol}</span>
                      </div>
                      <Badge variant="secondary">{(pool.fee * 100).toFixed(1)}% Fee</Badge>
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddLiquidity(pool)}
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Add
                      </Button>
                      {parseFloat(pool.myLiquidity || "0") > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveLiquidity(pool)}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">TVL</p>
                      <p className="font-medium">${formatCurrency(pool.tvl, 0)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">24h Volume</p>
                      <p className="font-medium">${formatCurrency(pool.volume24h, 0)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">APY</p>
                      <p className="font-medium text-green-600">{pool.apy.toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">My Liquidity</p>
                      <p className="font-medium">
                        {parseFloat(pool.myLiquidity || "0") > 0 
                          ? `$${formatCurrency(parseFloat(pool.myLiquidity), 2)}`
                          : "-"
                        }
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Pool Composition</span>
                      <span>
                        {formatCurrency(parseFloat(pool.reserve0), 2)} {pool.token0.symbol} + {" "}
                        {formatCurrency(parseFloat(pool.reserve1), 0)} {pool.token1.symbol}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="my-positions" className="space-y-4">
          {userPositions.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Droplets className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Liquidity Positions</h3>
                <p className="text-muted-foreground mb-4">
                  You don't have any active liquidity positions yet.
                </p>
                <Button onClick={() => setAddLiquidityOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Position
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {userPositions.map((position) => {
                const pool = pools.find(p => p.id === position.poolId);
                if (!pool) return null;

                return (
                  <Card key={position.poolId}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-1">
                            <span className="text-lg font-bold">{pool.token0.symbol}</span>
                            <span className="text-muted-foreground">/</span>
                            <span className="text-lg font-bold">{pool.token1.symbol}</span>
                          </div>
                          <Badge variant="secondary">
                            {position.share.toFixed(2)}% of pool
                          </Badge>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveLiquidity(pool)}
                        >
                          Remove
                        </Button>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="text-muted-foreground">Position Value</p>
                          <p className="font-medium">${formatCurrency(position.value, 2)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">LP Tokens</p>
                          <p className="font-medium">{formatCurrency(parseFloat(position.lpTokens), 6)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Pending Rewards</p>
                          <p className="font-medium text-green-600">
                            {formatCurrency(parseFloat(position.rewards), 6)} tokens
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">APY</p>
                          <p className="font-medium text-green-600">{pool.apy.toFixed(1)}%</p>
                        </div>
                      </div>

                      <div className="mt-4 pt-4 border-t">
                        <div className="grid grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className="text-muted-foreground">Pooled {pool.token0.symbol}:</span>
                            <span className="ml-2 font-medium">
                              {formatCurrency(parseFloat(position.token0Amount), 6)}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Pooled {pool.token1.symbol}:</span>
                            <span className="ml-2 font-medium">
                              {formatCurrency(parseFloat(position.token1Amount), 2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <CreatePoolDialog
        open={createPoolOpen}
        onClose={() => setCreatePoolOpen(false)}
        onSuccess={onPoolCreated}
      />

      {selectedPool && (
        <AddLiquidityDialog
          open={addLiquidityOpen}
          onClose={() => setAddLiquidityOpen(false)}
          pool={selectedPool}
          onSuccess={onLiquidityAdded}
        />
      )}
      
      {selectedPool && (
        <RemoveLiquidityDialog
          open={removeLiquidityOpen}
          onClose={() => setRemoveLiquidityOpen(false)}
          pool={selectedPool}
          onSuccess={onLiquidityRemoved}
        />
      )}
    </div>
  );
};
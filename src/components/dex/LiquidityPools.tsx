import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, TrendingUp, Droplets, Search, Filter } from "lucide-react";
import { LiquidityPool, LiquidityPosition } from "@/types/contracts";
import { dexService } from "@/services/contracts/dexService";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { AddLiquidityDialog } from "./dialogs/AddLiquidityDialog";
import { RemoveLiquidityDialog } from "./dialogs/RemoveLiquidityDialog";
import { CreatePoolDialog } from "./dialogs/CreatePoolDialog";
import { ImpermanentLossCalculator } from "./ImpermanentLossCalculator";
import { CreateWETHWHAIPoolButton } from "./CreateWETHWHAIPoolButton";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useNetwork } from "@/contexts/NetworkContext";

export const LiquidityPools: React.FC = () => {
  const navigate = useNavigate();
  const { currentNetworkKey } = useNetwork();
  const [pools, setPools] = useState<LiquidityPool[]>([]);
  const [userPositions, setUserPositions] = useState<LiquidityPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [addLiquidityOpen, setAddLiquidityOpen] = useState(false);
  const [removeLiquidityOpen, setRemoveLiquidityOpen] = useState(false);
  const [createPoolOpen, setCreatePoolOpen] = useState(false);
  const [selectedPool, setSelectedPool] = useState<LiquidityPool | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<'tvl' | 'apy' | 'volume'>('tvl');
  const [networkFilter, setNetworkFilter] = useState<string>("all");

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

  // Filter and sort pools
  const filteredPools = pools
    .filter(pool => {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = (
        pool.token0.symbol.toLowerCase().includes(searchLower) ||
        pool.token1.symbol.toLowerCase().includes(searchLower) ||
        `${pool.token0.symbol}/${pool.token1.symbol}`.toLowerCase().includes(searchLower)
      );
      const matchesNetwork = networkFilter === "all" || pool.network === networkFilter;
      return matchesSearch && matchesNetwork;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'tvl':
          return (b.tvl || 0) - (a.tvl || 0);
        case 'apy':
          return (b.apy || 0) - (a.apy || 0);
        case 'volume':
          return 0;
        default:
          return 0;
      }
    });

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
      {/* WETH/WHAI Pool Management - On-Chain */}
      <CreateWETHWHAIPoolButton />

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
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all-pools" className="text-xs md:text-sm">
            <span className="truncate">All Pools</span>
          </TabsTrigger>
          <TabsTrigger value="my-positions" className="text-xs md:text-sm">
            <span className="truncate">My Positions</span>
          </TabsTrigger>
          <TabsTrigger value="calculator" className="text-xs md:text-sm">
            <span className="truncate">IL Calculator</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all-pools" className="space-y-4">
          {/* Search and Filter Controls */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search pools by token..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={networkFilter} onValueChange={setNetworkFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Networks" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Networks</SelectItem>
                <SelectItem value={currentNetworkKey}>{currentNetworkKey}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger className="w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tvl">Sort by TVL</SelectItem>
                <SelectItem value="apy">Sort by APY</SelectItem>
                <SelectItem value="volume">Sort by Volume</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4">
            {filteredPools.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Droplets className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No pools found</h3>
                  <p className="text-muted-foreground">
                    Try adjusting your search criteria
                  </p>
                </CardContent>
              </Card>
            ) : (
              filteredPools.map((pool) => (
              <Card 
                key={pool.id} 
                className="hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => navigate(`/dex/pools/${pool.id}`)}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-1">
                        <span className="text-lg font-bold">{pool.token0.symbol}</span>
                        <span className="text-muted-foreground">/</span>
                        <span className="text-lg font-bold">{pool.token1.symbol}</span>
                      </div>
                      <Badge variant="secondary">{(pool.fee * 100).toFixed(1)}% Fee</Badge>
                      {pool.network && (
                        <Badge variant="outline" className="ml-2">
                          {pool.network}
                        </Badge>
                      )}
                    </div>
                    <div className="flex space-x-2" onClick={(e) => e.stopPropagation()}>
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

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">TVL</p>
                      <p className="font-medium">${formatCurrency(pool.tvl, 0)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">APY</p>
                      <p className="font-medium text-green-600">{pool.apy.toFixed(1)}%</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Fee Rate</p>
                      <p className="font-medium">{(pool.fee * 100).toFixed(2)}%</p>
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
            ))
            )}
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

        <TabsContent value="calculator" className="space-y-4">
          <ImpermanentLossCalculator />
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
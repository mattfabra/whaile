import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { mlPortfolioOptimizer } from "@/services/ai/mlPortfolioOptimizer";
import { Brain, TrendingUp, Target, Zap, Activity, BarChart3, Shield, Sparkles } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

export const MLDashboard: React.FC = () => {
  const [predictions, setPredictions] = useState<any[]>([]);
  const [optimization, setOptimization] = useState<any>(null);
  const [sentiment, setSentiment] = useState<any[]>([]);
  const [strategies, setStrategies] = useState<any[]>([]);
  const [marketRegime, setMarketRegime] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const { toast } = useToast();

  useEffect(() => {
    loadMLData();
  }, []);

  const loadMLData = async () => {
    try {
      setLoading(true);
      const assets = ['BTC', 'ETH', 'SOL', 'AVAX', 'LINK'];
      
      const [
        predictionsData,
        optimizationData,
        sentimentData,
        strategiesData,
        regimeData
      ] = await Promise.all([
        mlPortfolioOptimizer.getPricePredictions(assets),
        mlPortfolioOptimizer.optimizePortfolio(
          { BTC: 5000, ETH: 3000, SOL: 1500, AVAX: 1000, LINK: 500 },
          { riskTolerance: 'medium', maxAssetWeight: 0.4, minAssetWeight: 0.1 }
        ),
        mlPortfolioOptimizer.getSentimentAnalysis(assets),
        mlPortfolioOptimizer.getAutoTradingStrategies(),
        mlPortfolioOptimizer.getMarketRegimeDetection()
      ]);

      setPredictions(predictionsData);
      setOptimization(optimizationData);
      setSentiment(sentimentData);
      setStrategies(strategiesData);
      setMarketRegime(regimeData);
    } catch (error) {
      console.error('Failed to load ML data:', error);
      toast({
        title: "Failed to Load",
        description: "Could not load ML analysis data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const enableStrategy = async (strategyId: string) => {
    try {
      const result = await mlPortfolioOptimizer.enableAutoTrading(strategyId, 5000, {
        maxPositionSize: 1000,
        stopLoss: 5,
        maxDailyTrades: 10
      });

      if (result.success) {
        toast({
          title: "Strategy Enabled",
          description: result.message,
        });
        loadMLData(); // Refresh data
      }
    } catch (error) {
      toast({
        title: "Failed to Enable",
        description: "Could not enable trading strategy",
        variant: "destructive",
      });
    }
  };

  const getSentimentColor = (sentiment: number) => {
    if (sentiment > 0.3) return 'text-green-600';
    if (sentiment < -0.3) return 'text-red-600';
    return 'text-yellow-600';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence > 0.8) return 'bg-green-500';
    if (confidence > 0.6) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="flex items-center justify-center h-64">
            <div className="flex items-center gap-3">
              <Brain className="h-6 w-6 animate-pulse" />
              <span>Loading AI Analysis...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            AI & Machine Learning Dashboard
          </CardTitle>
          <CardDescription>
            Advanced AI-powered portfolio optimization and predictive analytics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="predictions" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="predictions">Predictions</TabsTrigger>
              <TabsTrigger value="optimization">Optimization</TabsTrigger>
              <TabsTrigger value="sentiment">Sentiment</TabsTrigger>
              <TabsTrigger value="strategies">Auto Trading</TabsTrigger>
              <TabsTrigger value="regime">Market Regime</TabsTrigger>
            </TabsList>

            <TabsContent value="predictions" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    ML Price Predictions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {predictions.map(prediction => (
                      <div key={prediction.asset} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <div className="font-medium">{prediction.asset}</div>
                            <div className="text-sm text-muted-foreground">
                              Next 24h prediction
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">${prediction.prediction.price.toLocaleString()}</div>
                            <Badge variant={
                              prediction.prediction.direction === 'up' ? 'default' : 
                              prediction.prediction.direction === 'down' ? 'destructive' : 'secondary'
                            }>
                              {prediction.prediction.direction.toUpperCase()}
                            </Badge>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Confidence:</span>
                            <span>{(prediction.prediction.confidence * 100).toFixed(1)}%</span>
                          </div>
                          <Progress 
                            value={prediction.prediction.confidence * 100} 
                            className="h-2"
                          />
                        </div>

                        <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
                          <div className="text-center">
                            <div className="text-muted-foreground">Technical</div>
                            <div className={`font-medium ${
                              prediction.signals.technical > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {prediction.signals.technical > 0 ? '+' : ''}{(prediction.signals.technical * 100).toFixed(0)}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="text-muted-foreground">Sentiment</div>
                            <div className={`font-medium ${
                              prediction.signals.sentiment > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {prediction.signals.sentiment > 0 ? '+' : ''}{(prediction.signals.sentiment * 100).toFixed(0)}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="text-muted-foreground">Fundamental</div>
                            <div className={`font-medium ${
                              prediction.signals.fundamental > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {prediction.signals.fundamental > 0 ? '+' : ''}{(prediction.signals.fundamental * 100).toFixed(0)}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="text-muted-foreground">Momentum</div>
                            <div className={`font-medium ${
                              prediction.signals.momentum > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {prediction.signals.momentum > 0 ? '+' : ''}{(prediction.signals.momentum * 100).toFixed(0)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="optimization" className="space-y-4">
              {optimization && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Portfolio Optimization
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                      <Card className="bg-muted/50">
                        <CardContent className="pt-4">
                          <div className="text-2xl font-bold text-green-600">
                            {(optimization.expectedReturn * 100).toFixed(1)}%
                          </div>
                          <div className="text-sm text-muted-foreground">Expected Return</div>
                        </CardContent>
                      </Card>
                      <Card className="bg-muted/50">
                        <CardContent className="pt-4">
                          <div className="text-2xl font-bold text-yellow-600">
                            {(optimization.expectedRisk * 100).toFixed(1)}%
                          </div>
                          <div className="text-sm text-muted-foreground">Expected Risk</div>
                        </CardContent>
                      </Card>
                      <Card className="bg-muted/50">
                        <CardContent className="pt-4">
                          <div className="text-2xl font-bold text-primary">
                            {optimization.sharpeRatio.toFixed(2)}
                          </div>
                          <div className="text-sm text-muted-foreground">Sharpe Ratio</div>
                        </CardContent>
                      </Card>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">Rebalance Recommendations</h4>
                        <div className="space-y-2">
                          {optimization.rebalanceActions.map((action: any, index: number) => (
                            <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                              <div className="flex items-center gap-3">
                                <Badge variant={
                                  action.action === 'buy' ? 'default' : 
                                  action.action === 'sell' ? 'destructive' : 'secondary'
                                }>
                                  {action.action.toUpperCase()}
                                </Badge>
                                <span className="font-medium">{action.asset}</span>
                              </div>
                              <div className="text-right">
                                <div className="font-medium">${action.amount.toFixed(0)}</div>
                                <Badge variant="outline" className="text-xs">
                                  {action.priority}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-medium mb-2">AI Reasoning</h4>
                        <div className="space-y-1">
                          {optimization.reasons.map((reason: string, index: number) => (
                            <div key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                              <Sparkles className="h-3 w-3" />
                              {reason}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="sentiment" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Sentiment Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {sentiment.map(s => (
                      <div key={s.asset} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <div className="font-medium">{s.asset}</div>
                            <div className="text-sm text-muted-foreground">
                              {s.mentions.toLocaleString()} mentions
                              {s.trending && <Badge className="ml-2 text-xs">Trending</Badge>}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className={`text-2xl font-bold ${getSentimentColor(s.overall)}`}>
                              {s.overall > 0 ? '+' : ''}{(s.overall * 100).toFixed(0)}
                            </div>
                            <div className="text-sm text-muted-foreground">Overall Score</div>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-3 text-sm">
                          <div className="text-center">
                            <div className="text-muted-foreground">Twitter</div>
                            <div className={`font-medium ${getSentimentColor(s.sources.twitter)}`}>
                              {(s.sources.twitter * 100).toFixed(0)}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="text-muted-foreground">Reddit</div>
                            <div className={`font-medium ${getSentimentColor(s.sources.reddit)}`}>
                              {(s.sources.reddit * 100).toFixed(0)}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="text-muted-foreground">News</div>
                            <div className={`font-medium ${getSentimentColor(s.sources.news)}`}>
                              {(s.sources.news * 100).toFixed(0)}
                            </div>
                          </div>
                          <div className="text-center">
                            <div className="text-muted-foreground">Whales</div>
                            <div className={`font-medium ${getSentimentColor(s.sources.whales)}`}>
                              {(s.sources.whales * 100).toFixed(0)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="strategies" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    Auto-Trading Strategies
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {strategies.map(strategy => (
                      <div key={strategy.id} className="p-4 border rounded-lg">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <div className="font-medium flex items-center gap-2">
                              {strategy.name}
                              {strategy.active && <Badge>Active</Badge>}
                            </div>
                            <div className="text-sm text-muted-foreground mt-1">
                              {strategy.description}
                            </div>
                          </div>
                          <Button 
                            size="sm"
                            variant={strategy.active ? "secondary" : "default"}
                            onClick={() => enableStrategy(strategy.id)}
                            disabled={strategy.active}
                          >
                            {strategy.active ? 'Active' : 'Enable'}
                          </Button>
                        </div>

                        <div className="grid grid-cols-4 gap-4 mb-3 text-sm">
                          <div>
                            <div className="text-muted-foreground">Expected Return</div>
                            <div className="font-medium text-green-600">+{strategy.expectedReturn}%</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Max Drawdown</div>
                            <div className="font-medium text-red-600">-{strategy.maxDrawdown}%</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Win Rate</div>
                            <div className="font-medium">{strategy.winRate}%</div>
                          </div>
                          <div>
                            <div className="text-muted-foreground">Risk Level</div>
                            <Badge variant={
                              strategy.riskLevel === 'conservative' ? 'secondary' :
                              strategy.riskLevel === 'moderate' ? 'default' : 'destructive'
                            }>
                              {strategy.riskLevel}
                            </Badge>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-sm">
                            <span className="text-muted-foreground">Signals: </span>
                            {strategy.signals.join(', ')}
                          </div>
                          {strategy.active && (
                            <div className="text-sm bg-muted/50 p-2 rounded">
                              Performance: +{strategy.performance.totalReturn}% ({strategy.performance.wins}W/{strategy.performance.losses}L)
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="regime" className="space-y-4">
              {marketRegime && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Shield className="h-5 w-5" />
                      Market Regime Detection
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-6">
                      <div className="text-center">
                        <div className="text-3xl font-bold mb-2">
                          {marketRegime.currentRegime.toUpperCase()} MARKET
                        </div>
                        <div className="text-muted-foreground">
                          Confidence: {(marketRegime.confidence * 100).toFixed(1)}% | Duration: {marketRegime.duration}
                        </div>
                        <Progress 
                          value={marketRegime.confidence * 100} 
                          className="w-1/2 mx-auto mt-2"
                        />
                      </div>

                      <div>
                        <h4 className="font-medium mb-3">Next Regime Probabilities</h4>
                        <div className="space-y-2">
                          {Object.entries(marketRegime.nextRegimeProb).map(([regime, prob]: [string, any]) => (
                            <div key={regime} className="flex items-center justify-between">
                              <span className="capitalize">{regime}</span>
                              <div className="flex items-center gap-2 w-1/2">
                                <Progress value={prob * 100} className="flex-1" />
                                <span className="text-sm w-12">{(prob * 100).toFixed(0)}%</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-medium mb-2">AI Recommendations</h4>
                        <div className="space-y-1">
                          {marketRegime.recommendations.map((rec: string, index: number) => (
                            <div key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                              <Brain className="h-3 w-3" />
                              {rec}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
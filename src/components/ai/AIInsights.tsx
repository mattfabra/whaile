import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Brain, TrendingUp, Shield, Lightbulb, Target, AlertTriangle } from 'lucide-react';
import { AIInsights as AIService, AIRecommendation, MarketPrediction } from '@/services/ai/aiInsights';
import { useWallet } from '@/contexts/WalletContext';

export const AIInsights = () => {
  const { assets } = useWallet();
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([]);
  const [predictions, setPredictions] = useState<MarketPrediction[]>([]);
  const [optimization, setOptimization] = useState<any>(null);
  const [riskFactors, setRiskFactors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadAIInsights = async () => {
      setIsLoading(true);
      
      // Simulate AI processing time
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const userRiskTolerance = 'moderate'; // This could come from user preferences
      const assetSymbols = assets.map(asset => asset.symbol);
      
      const aiRecommendations = AIService.generateRecommendations(assets, userRiskTolerance);
      const marketPredictions = AIService.generateMarketPredictions(assetSymbols);
      const portfolioOptimization = AIService.optimizePortfolio(assets);
      const riskAnalysis = AIService.analyzeRiskFactors(assets);
      
      setRecommendations(aiRecommendations);
      setPredictions(marketPredictions);
      setOptimization(portfolioOptimization);
      setRiskFactors(riskAnalysis);
      setIsLoading(false);
    };

    if (assets.length > 0) {
      loadAIInsights();
    }
  }, [assets]);

  const handleOptimizePortfolio = () => {
    // In a real app, this would execute the optimization
    console.log('Optimizing portfolio...', optimization);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Brain className="h-8 w-8 animate-pulse mx-auto mb-2" />
          <p>AI is analyzing your portfolio...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-6">
        <Brain className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">AI-Powered Insights</h2>
      </div>

      <Tabs defaultValue="recommendations" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          <TabsTrigger value="predictions">Predictions</TabsTrigger>
          <TabsTrigger value="optimization">Optimization</TabsTrigger>
          <TabsTrigger value="risk">Risk Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations" className="space-y-4">
          {recommendations.length === 0 ? (
            <Card>
              <CardContent className="text-center py-6">
                <Lightbulb className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-muted-foreground">No AI recommendations available</p>
              </CardContent>
            </Card>
          ) : (
            recommendations.map((rec) => (
              <Card key={rec.id} className="border-l-4 border-l-primary">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      {rec.type === 'buy' && <TrendingUp className="h-4 w-4 text-success" />}
                      {rec.type === 'sell' && <TrendingUp className="h-4 w-4 text-destructive rotate-180" />}
                      {rec.type === 'hold' && <Target className="h-4 w-4 text-warning" />}
                      {rec.type === 'rebalance' && <Shield className="h-4 w-4 text-info" />}
                      <span className="capitalize">{rec.type} {rec.asset}</span>
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant={rec.riskLevel === 'low' ? 'secondary' : rec.riskLevel === 'medium' ? 'outline' : 'destructive'}>
                        {rec.riskLevel} risk
                      </Badge>
                      <Badge variant="outline">{rec.timeframe}</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-3">{rec.reasoning}</p>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Confidence</p>
                      <div className="flex items-center gap-2">
                        <Progress value={rec.confidence * 100} className="flex-1" />
                        <span className="text-sm font-medium">{(rec.confidence * 100).toFixed(0)}%</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Expected Return</p>
                      <p className={`font-semibold ${rec.expectedReturn >= 0 ? 'text-success' : 'text-destructive'}`}>
                        {rec.expectedReturn >= 0 ? '+' : ''}{rec.expectedReturn.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  {rec.actionRequired && (
                    <Button className="w-full" variant="outline">
                      Take Action
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>

        <TabsContent value="predictions" className="space-y-4">
          <div className="grid gap-4">
            {predictions.map((prediction) => (
              <Card key={prediction.asset}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    {prediction.asset}
                    <span className="text-lg font-mono">${prediction.currentPrice.toFixed(2)}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4">
                    {prediction.predictions.map((pred) => (
                      <div key={pred.timeframe} className="text-center">
                        <p className="text-xs text-muted-foreground mb-1">{pred.timeframe}</p>
                        <p className="font-semibold">${pred.predictedPrice.toFixed(2)}</p>
                        <Badge 
                          variant={pred.trend === 'bullish' ? 'default' : pred.trend === 'bearish' ? 'destructive' : 'secondary'}
                          className="text-xs"
                        >
                          {pred.trend}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {(pred.confidence * 100).toFixed(0)}% confidence
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="optimization" className="space-y-4">
          {optimization && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Portfolio Optimization</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Expected Return Increase</p>
                      <p className="text-lg font-bold text-success">+{optimization.expectedImprovement.returnIncrease.toFixed(1)}%</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Risk Reduction</p>
                      <p className="text-lg font-bold text-success">-{optimization.expectedImprovement.riskReduction.toFixed(1)}%</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Sharpe Improvement</p>
                      <p className="text-lg font-bold text-success">+{optimization.expectedImprovement.sharpeImprovement.toFixed(2)}</p>
                    </div>
                  </div>
                  
                  <Button onClick={handleOptimizePortfolio} className="w-full mb-4">
                    Apply Optimization
                  </Button>

                  <div className="space-y-3">
                    <h4 className="font-semibold">Recommended Actions:</h4>
                    {optimization.rebalanceActions.map((action: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                        <div>
                          <p className="font-medium">{action.action.toUpperCase()} {action.asset}</p>
                          <p className="text-xs text-muted-foreground">{action.reason}</p>
                        </div>
                        <p className="font-mono">{action.amount}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        <TabsContent value="risk" className="space-y-4">
          <div className="space-y-4">
            {riskFactors.map((factor, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <AlertTriangle className={`h-4 w-4 ${
                        factor.risk > 70 ? 'text-destructive' :
                        factor.risk > 40 ? 'text-warning' : 'text-success'
                      }`} />
                      {factor.factor}
                    </span>
                    <Badge variant={factor.risk > 70 ? 'destructive' : factor.risk > 40 ? 'outline' : 'secondary'}>
                      {factor.risk}% risk
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Progress value={factor.risk} className="mb-3" />
                  <p className="text-sm text-muted-foreground mb-2">{factor.description}</p>
                  <div className="bg-muted p-3 rounded-lg">
                    <p className="text-sm font-medium mb-1">Mitigation Strategy:</p>
                    <p className="text-sm text-muted-foreground">{factor.mitigation}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
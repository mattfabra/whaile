import { MLDashboard } from "@/components/ai/MLDashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, Zap } from "lucide-react";

const AIAnalytics = () => {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            AI Analytics
          </h1>
          <p className="text-muted-foreground">
            Machine learning powered portfolio optimization and market insights
          </p>
        </div>
        <Badge variant="secondary" className="px-3 py-1">
          <Brain className="w-4 h-4 mr-2" />
          AI Powered
        </Badge>
      </div>

      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            AI Features
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div className="text-center">
              <div className="font-semibold text-primary">Price Predictions</div>
              <div className="text-muted-foreground">ML-based forecasting</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-primary">Portfolio Optimization</div>
              <div className="text-muted-foreground">Risk-adjusted returns</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-primary">Sentiment Analysis</div>
              <div className="text-muted-foreground">Social media insights</div>
            </div>
            <div className="text-center">
              <div className="font-semibold text-primary">Auto Trading</div>
              <div className="text-muted-foreground">Strategy automation</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <MLDashboard />
    </div>
  );
};

export default AIAnalytics;
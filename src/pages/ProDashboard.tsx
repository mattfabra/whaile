import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RealTimeAnalytics } from '@/components/analytics/RealTimeAnalytics';
import { AIInsights } from '@/components/ai/AIInsights';
import { AdvancedTradingTools } from '@/components/trading/AdvancedTradingTools';
import { SocialTradingHub } from '@/components/social/SocialTradingHub';
import { PortfolioAnalytics } from '@/components/pro/PortfolioAnalytics';
import { TechnicalIndicators } from '@/components/pro/TechnicalIndicators';
import { TradingTools } from '@/components/pro/TradingTools';
import { SmartNotifications } from '@/components/notifications/SmartNotifications';

export default function ProDashboard() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
          Professional Trading Suite
        </h1>
        <p className="text-muted-foreground mt-2">
          Advanced analytics, AI insights, and professional trading tools
        </p>
      </div>

      <Tabs defaultValue="analytics" className="w-full">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="ai">AI Insights</TabsTrigger>
          <TabsTrigger value="trading">Trading</TabsTrigger>
          <TabsTrigger value="social">Social</TabsTrigger>
          <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
          <TabsTrigger value="technical">Technical</TabsTrigger>
          <TabsTrigger value="notifications">Alerts</TabsTrigger>
        </TabsList>

        <TabsContent value="analytics">
          <RealTimeAnalytics />
        </TabsContent>

        <TabsContent value="ai">
          <AIInsights />
        </TabsContent>

        <TabsContent value="trading">
          <AdvancedTradingTools />
        </TabsContent>

        <TabsContent value="social">
          <SocialTradingHub />
        </TabsContent>

        <TabsContent value="portfolio">
          <div className="space-y-6">
            <PortfolioAnalytics />
            <TradingTools />
          </div>
        </TabsContent>

        <TabsContent value="technical">
          <TechnicalIndicators />
        </TabsContent>

        <TabsContent value="notifications">
          <SmartNotifications />
        </TabsContent>
      </Tabs>
    </div>
  );
}
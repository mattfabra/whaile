import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Smartphone, Shield, Zap, Cloud, Settings, BarChart3 } from 'lucide-react';
import { ServiceWorkerManager } from '@/components/performance/ServiceWorkerManager';
import { BiometricAuth } from '@/components/security/BiometricAuth';
import { MultiSigWallet } from '@/components/security/MultiSigWallet';
import { DCAManager } from '@/components/automation/DCAManager';
import { PortfolioRebalancer } from '@/components/automation/PortfolioRebalancer';
import { APIManager } from '@/components/enterprise/APIManager';
import { useMobile } from '@/contexts/MobileContext';

const MobileDashboard: React.FC = () => {
  const { isNative, deviceInfo, networkStatus } = useMobile();

  return (
    <div className="min-h-screen bg-background p-4 pb-20">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Mobile-First Experience</h1>
          <p className="text-muted-foreground">
            Advanced security, automation, and enterprise features
          </p>
        </div>

        {/* Mobile Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5" />
              Mobile Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">
                  {isNative ? 'Native' : 'Web'}
                </div>
                <div className="text-sm text-muted-foreground">Platform</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">
                  {deviceInfo?.platform || 'Unknown'}
                </div>
                <div className="text-sm text-muted-foreground">Device</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">
                  {networkStatus?.connected ? 'Online' : 'Offline'}
                </div>
                <div className="text-sm text-muted-foreground">Network</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Feature Tabs */}
        <Tabs defaultValue="security" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="security" className="flex items-center gap-1">
              <Shield className="h-4 w-4" />
              Security
            </TabsTrigger>
            <TabsTrigger value="automation" className="flex items-center gap-1">
              <Zap className="h-4 w-4" />
              Automation
            </TabsTrigger>
            <TabsTrigger value="performance" className="flex items-center gap-1">
              <Cloud className="h-4 w-4" />
              Performance
            </TabsTrigger>
            <TabsTrigger value="enterprise" className="flex items-center gap-1">
              <Settings className="h-4 w-4" />
              Enterprise
            </TabsTrigger>
          </TabsList>

          <TabsContent value="security" className="space-y-6">
            <MultiSigWallet />
          </TabsContent>

          <TabsContent value="automation" className="space-y-6">
            <Tabs defaultValue="dca" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="dca">DCA Strategies</TabsTrigger>
                <TabsTrigger value="rebalance">Portfolio Rebalancing</TabsTrigger>
              </TabsList>
              <TabsContent value="dca">
                <DCAManager />
              </TabsContent>
              <TabsContent value="rebalance">
                <PortfolioRebalancer />
              </TabsContent>
            </Tabs>
          </TabsContent>

          <TabsContent value="performance" className="space-y-6">
            <ServiceWorkerManager />
          </TabsContent>

          <TabsContent value="enterprise" className="space-y-6">
            <APIManager />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default MobileDashboard;
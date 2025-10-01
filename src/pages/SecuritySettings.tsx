import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TwoFactorManagement } from "@/components/auth/TwoFactorManagement";
import { KYCVerification } from "@/components/security/KYCVerification";
import { SecurityMonitor } from "@/components/security/SecurityMonitor";
import { ActivityLogs } from "@/components/security/ActivityLogs";
import { AlertSettings } from "@/components/security/AlertSettings";
import { Shield, FileCheck, Activity, ScrollText, Bell } from "lucide-react";
import { Header } from "@/components/layout/Header";

const SecuritySettings = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Security Settings</h1>
          <p className="text-muted-foreground">
            Manage your account security and verification
          </p>
        </div>

        <Tabs defaultValue="monitor" className="w-full">
          <TabsList className="grid w-full max-w-4xl grid-cols-5">
            <TabsTrigger value="monitor" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Monitor
            </TabsTrigger>
            <TabsTrigger value="logs" className="flex items-center gap-2">
              <ScrollText className="h-4 w-4" />
              Logs
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Alerts
            </TabsTrigger>
            <TabsTrigger value="2fa" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              2FA
            </TabsTrigger>
            <TabsTrigger value="kyc" className="flex items-center gap-2">
              <FileCheck className="h-4 w-4" />
              KYC
            </TabsTrigger>
          </TabsList>

          <TabsContent value="monitor" className="mt-6">
            <SecurityMonitor />
          </TabsContent>

          <TabsContent value="logs" className="mt-6">
            <ActivityLogs />
          </TabsContent>

          <TabsContent value="alerts" className="mt-6">
            <AlertSettings />
          </TabsContent>

          <TabsContent value="2fa" className="mt-6">
            <TwoFactorManagement />
          </TabsContent>

          <TabsContent value="kyc" className="mt-6">
            <KYCVerification />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SecuritySettings;

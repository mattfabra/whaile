import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TwoFactorManagement } from "@/components/auth/TwoFactorManagement";
import { KYCVerification } from "@/components/security/KYCVerification";
import { SecurityMonitor } from "@/components/security/SecurityMonitor";
import { Shield, FileCheck, Activity } from "lucide-react";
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
          <TabsList className="grid w-full max-w-2xl grid-cols-3">
            <TabsTrigger value="monitor" className="flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Security Monitor
            </TabsTrigger>
            <TabsTrigger value="2fa" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Two-Factor Auth
            </TabsTrigger>
            <TabsTrigger value="kyc" className="flex items-center gap-2">
              <FileCheck className="h-4 w-4" />
              KYC Verification
            </TabsTrigger>
          </TabsList>

          <TabsContent value="monitor" className="mt-6">
            <SecurityMonitor />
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

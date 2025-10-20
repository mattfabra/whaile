import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Lock, Unlock, History, BookOpen } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TransactionHistory } from "@/components/wallet/TransactionHistory";
import { AddressBook } from "@/components/wallet/AddressBook";

interface LockedWalletViewProps {
  onUnlock: () => void;
}

export function LockedWalletView({ onUnlock }: LockedWalletViewProps) {
  return (
    <div className="space-y-6">
      {/* Locked State Banner */}
      <Card className="border-warning/50 bg-warning/5">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <Lock className="h-6 w-6 text-warning" />
              <div>
                <CardTitle className="text-xl">🔒 Wallet WhAiLe Bloqueada</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Desbloqueie sua wallet para acessar saldo, enviar transações e gerenciar tokens.
                </p>
              </div>
            </div>
            <Button onClick={onUnlock} className="gap-2">
              <Unlock className="h-4 w-4" />
              Desbloquear Wallet
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Limited Tabs */}
      <Tabs defaultValue="history" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">Histórico</span>
          </TabsTrigger>
          <TabsTrigger value="addresses" className="gap-2">
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">Endereços</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="history">
          <TransactionHistory />
        </TabsContent>

        <TabsContent value="addresses">
          <AddressBook />
        </TabsContent>
      </Tabs>
    </div>
  );
}

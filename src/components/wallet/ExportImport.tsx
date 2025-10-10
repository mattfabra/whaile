import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useLocalWallet } from "@/contexts/LocalWalletContext";
import { AlertTriangle, Download, Eye, EyeOff } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";

export function ExportImport() {
  const { mnemonic, address } = useLocalWallet();
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [password, setPassword] = useState("");
  const [showExportDialog, setShowExportDialog] = useState(false);

  const handleCopyMnemonic = () => {
    if (mnemonic) {
      navigator.clipboard.writeText(mnemonic);
      toast({ title: "Seed phrase copied to clipboard!" });
    }
  };

  const handleExport = () => {
    if (!password) {
      toast({ title: "Please enter password", variant: "destructive" });
      return;
    }
    // In a real implementation, verify password before showing sensitive data
    setShowExportDialog(true);
  };

  return (
    <div className="space-y-6">
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Security Warning</AlertTitle>
        <AlertDescription>
          Never share your seed phrase or private key with anyone. Anyone with access to these can steal your funds.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Export Seed Phrase</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Your seed phrase is the master key to your wallet. Store it safely offline.
          </p>

          <div className="space-y-2">
            <Label htmlFor="password">Confirm Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
            <DialogTrigger asChild>
              <Button onClick={handleExport} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Export Seed Phrase
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Your Seed Phrase</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Write this down on paper and store it in a safe place. Do not store it digitally.
                  </AlertDescription>
                </Alert>
                
                <div className="relative">
                  <div className={`p-4 bg-muted rounded-lg font-mono text-sm ${
                    !showMnemonic ? 'blur-sm select-none' : ''
                  }`}>
                    {mnemonic || "No seed phrase available"}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2"
                    onClick={() => setShowMnemonic(!showMnemonic)}
                  >
                    {showMnemonic ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                {showMnemonic && (
                  <Button onClick={handleCopyMnemonic} className="w-full">
                    Copy to Clipboard
                  </Button>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Export Private Key</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Your private key gives direct access to this specific account.
          </p>
          
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Coming soon: Private key export functionality
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    </div>
  );
}

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Shield, Upload, CheckCircle, AlertCircle, ArrowRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface KYCLimits {
  currentLevel: number;
  dailyLimit: number;
  perTransactionLimit: number;
  status: string;
  canUpgrade: boolean;
  nextLevel?: {
    level: number;
    dailyLimit: number;
    perTransactionLimit: number;
    requirements: string[];
  };
}

export const KYCVerification = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [limits, setLimits] = useState<KYCLimits | null>(null);
  const [documentType, setDocumentType] = useState<string>("");
  const [documentFile, setDocumentFile] = useState<File | null>(null);

  const fetchLimits = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('kyc-verification', {
        body: { action: 'get_limits' }
      });

      if (error) throw error;
      if (data.success) {
        setLimits(data.limits);
      }
    } catch (error: any) {
      console.error('Error fetching KYC limits:', error);
    }
  };

  useState(() => {
    fetchLimits();
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setDocumentFile(e.target.files[0]);
    }
  };

  const handleSubmitKYC = async (level: 'basic' | 'advanced') => {
    if (!documentType || !documentFile) {
      toast({
        title: "Missing Information",
        description: "Please select document type and upload a file",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.readAsDataURL(documentFile);
      
      reader.onload = async () => {
        const base64Data = reader.result as string;

        const { data, error } = await supabase.functions.invoke('kyc-verification', {
          body: {
            action: level === 'basic' ? 'submit_basic' : 'submit_advanced',
            documentType,
            documentData: base64Data
          }
        });

        if (error) throw error;

        if (data.success) {
          toast({
            title: "KYC Verification Successful",
            description: `You've been upgraded to level ${data.newLevel}`,
          });
          setLimits(data.limits);
          setDocumentFile(null);
          setDocumentType("");
        } else {
          throw new Error(data.error);
        }
      };

      reader.onerror = () => {
        throw new Error('Failed to read file');
      };
    } catch (error: any) {
      toast({
        title: "Verification Failed",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatLimit = (limit: number) => {
    if (limit === -1) return "Unlimited";
    return `$${limit.toLocaleString()}`;
  };

  const getLevelBadge = (level: number) => {
    switch (level) {
      case 0:
        return <Badge variant="outline">Basic</Badge>;
      case 1:
        return <Badge className="bg-blue-500">Verified</Badge>;
      case 2:
        return <Badge className="bg-green-500">Premium</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  if (!limits) {
    return (
      <Card className="p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Current Status */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-primary" />
            <div>
              <h3 className="text-lg font-semibold">KYC Verification Status</h3>
              <p className="text-sm text-muted-foreground">{limits.status.replace('_', ' ').toUpperCase()}</p>
            </div>
          </div>
          {getLevelBadge(limits.currentLevel)}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Daily Limit</p>
            <p className="text-2xl font-bold">{formatLimit(limits.dailyLimit)}</p>
          </div>
          <div className="p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Per Transaction</p>
            <p className="text-2xl font-bold">{formatLimit(limits.perTransactionLimit)}</p>
          </div>
        </div>
      </Card>

      {/* Upgrade Section */}
      {limits.canUpgrade && limits.nextLevel && (
        <Card className="p-6">
          <div className="flex items-start gap-3 mb-4">
            <AlertCircle className="h-5 w-5 text-primary mt-0.5" />
            <div>
              <h3 className="text-lg font-semibold mb-2">Upgrade to Level {limits.nextLevel.level}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Increase your limits to {formatLimit(limits.nextLevel.dailyLimit)} daily
                and {formatLimit(limits.nextLevel.perTransactionLimit)} per transaction
              </p>
            </div>
          </div>

          <Alert className="mb-6">
            <AlertDescription>
              <p className="font-medium mb-2">Requirements:</p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                {limits.nextLevel.requirements.map((req, idx) => (
                  <li key={idx}>{req}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <div>
              <Label htmlFor="document-type">Document Type</Label>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger id="document-type">
                  <SelectValue placeholder="Select document type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="id">Government ID</SelectItem>
                  <SelectItem value="passport">Passport</SelectItem>
                  <SelectItem value="driver_license">Driver's License</SelectItem>
                  {limits.currentLevel >= 1 && (
                    <SelectItem value="proof_of_address">Proof of Address</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="document-upload">Upload Document</Label>
              <Input
                id="document-upload"
                type="file"
                accept="image/*,.pdf"
                onChange={handleFileChange}
                disabled={isLoading}
              />
              {documentFile && (
                <p className="text-sm text-muted-foreground mt-2 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  {documentFile.name}
                </p>
              )}
            </div>

            <Button
              onClick={() => handleSubmitKYC(limits.currentLevel === 0 ? 'basic' : 'advanced')}
              disabled={isLoading || !documentType || !documentFile}
              className="w-full"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Verifying...
                </>
              ) : (
                <>
                  Submit Verification
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </Card>
      )}

      {/* Completed */}
      {!limits.canUpgrade && limits.currentLevel === 2 && (
        <Card className="p-6">
          <div className="flex items-center gap-3 text-green-500">
            <CheckCircle className="h-6 w-6" />
            <div>
              <h3 className="text-lg font-semibold">Fully Verified</h3>
              <p className="text-sm text-muted-foreground">
                You have unlimited trading privileges
              </p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

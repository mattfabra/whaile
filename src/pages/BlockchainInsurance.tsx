
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Check, ArrowLeft, AlertCircle, FileText } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

const BlockchainInsurance = () => {
  const navigate = useNavigate();
  const [selectedService, setSelectedService] = useState("");
  const [coverage, setCoverage] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [policyDetails, setPolicyDetails] = useState<{
    service: string;
    coverage: string;
    premium: string;
    total: string;
    id: string;
  } | null>(null);
  const { toast } = useToast();

  const calculatePremium = (coverageAmount: string, serviceType: string) => {
    if (!coverageAmount || isNaN(Number(coverageAmount))) return { premium: "0.00", total: "0.00" };
    
    const amount = Number(coverageAmount);
    let premiumRate = 0.05; // Default 5%
    
    // Different rates based on service type
    switch (serviceType) {
      case "flight":
        premiumRate = 0.04;
        break;
      case "delivery":
        premiumRate = 0.03;
        break;
      case "event":
        premiumRate = 0.05;
        break;
      case "smart-contract":
        premiumRate = 0.08;
        break;
      default:
        premiumRate = 0.05;
    }
    
    const premium = amount * premiumRate;
    const oracleFee = 5;
    const networkFee = 2.5;
    const total = premium + oracleFee + networkFee;
    
    return {
      premium: premium.toFixed(2),
      total: total.toFixed(2)
    };
  };

  const handlePurchase = () => {
    if (!selectedService || !coverage || Number(coverage) <= 0) {
      toast({
        title: "Error",
        description: "Please select a service and enter a valid coverage amount",
        variant: "destructive",
      });
      return;
    }

    const { premium, total } = calculatePremium(coverage, selectedService);
    const policyId = `POL-${Math.floor(Math.random() * 10000)}-${Date.now().toString().slice(-4)}`;
    
    setPolicyDetails({
      service: selectedService,
      coverage,
      premium,
      total,
      id: policyId
    });
    
    setShowConfirmation(true);
  };

  const confirmPurchase = () => {
    toast({
      title: "Policy Purchased",
      description: `Your policy NFT has been minted with ID: ${policyDetails?.id}`,
    });
    setShowConfirmation(false);
    setSelectedService("");
    setCoverage("");
  };

  const getServiceName = (value: string) => {
    switch (value) {
      case "flight": return "Flight Insurance";
      case "delivery": return "Delivery Insurance";
      case "event": return "Event Insurance";
      case "smart-contract": return "Smart Contract Protection";
      default: return "Insurance Service";
    }
  };

  const { premium, total } = calculatePremium(coverage, selectedService);

  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Voltar
      </Button>

      <main className="space-y-6">
        <div className="space-y-6">
          <Card className="p-6">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="h-8 w-8 text-primary" />
              <h1 className="text-3xl font-bold">Blockchain Insurance</h1>
            </div>

            <p className="text-muted-foreground mb-6">
              Protect your digital assets with our decentralized insurance solution powered by smart contracts and oracles.
              Get instant, automated payouts when covered events occur, verified by trusted oracle networks.
            </p>

            <div className="grid gap-6 md:grid-cols-2 mb-8">
              <Card className="p-4">
                <h3 className="font-semibold mb-4">What's Covered</h3>
                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Smart contract failures and exploits</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Flight delays and cancellations</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Delivery guarantees</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Event cancellation protection</span>
                  </li>
                </ul>
              </Card>

              <Card className="p-4">
                <h3 className="font-semibold mb-4">Key Features</h3>
                <ul className="space-y-3">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Oracle-powered automatic verification</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Instant payouts via smart contracts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>NFT policy certificate</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-success" />
                    <span>Real-time oracle data feeds</span>
                  </li>
                </ul>
              </Card>
            </div>

            <Card className="p-6 mb-8">
              <h3 className="font-semibold mb-4">Get Coverage</h3>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Select Service</label>
                  <Select onValueChange={setSelectedService} value={selectedService}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose service type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="flight">Flight Insurance</SelectItem>
                      <SelectItem value="delivery">Delivery Insurance</SelectItem>
                      <SelectItem value="event">Event Insurance</SelectItem>
                      <SelectItem value="smart-contract">Smart Contract Protection</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Coverage Amount (USD)</label>
                  <Input 
                    type="number" 
                    placeholder="Enter coverage amount"
                    value={coverage}
                    onChange={(e) => setCoverage(e.target.value)}
                  />
                </div>

                <div className="bg-muted p-4 rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Base Premium</span>
                    <span className="font-medium">${premium}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Oracle Service Fee</span>
                    <span className="font-medium">$5.00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Network Fee</span>
                    <span className="font-medium">$2.50</span>
                  </div>
                  <div className="border-t pt-2 mt-2">
                    <div className="flex justify-between">
                      <span className="font-medium">Total</span>
                      <span className="font-medium">${total}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <AlertCircle className="h-4 w-4" />
                  <span>Premium is locked in a smart contract and automatically released upon claim verification by oracles</span>
                </div>

                <Button 
                  className="w-full bg-primary hover:bg-primary/90 text-primary-foreground text-[13px] sm:text-sm" 
                  size="lg"
                  onClick={handlePurchase}
                >
                  Purchase Insurance & Mint Policy NFT
                </Button>
              </div>
            </Card>

            <div className="bg-muted p-4 rounded-lg">
              <h3 className="font-semibold mb-2">How It Works</h3>
              <ol className="space-y-2 list-decimal list-inside text-muted-foreground">
                <li>Select your coverage type and amount</li>
                <li>Smart contract locks the premium payment</li>
                <li>Receive your policy as an NFT</li>
                <li>Oracles monitor for covered events</li>
                <li>Automatic payout if conditions are met</li>
              </ol>
            </div>
          </Card>
        </div>
      </main>

      <Dialog open={showConfirmation} onOpenChange={setShowConfirmation}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Insurance Purchase</DialogTitle>
            <DialogDescription>Review your policy details before confirming</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {policyDetails && (
              <>
                <div className="relative bg-muted p-5 rounded-lg flex items-center justify-center">
                  <div className="absolute top-0 right-0 left-0 h-2 bg-primary rounded-t-lg"></div>
                  <div className="text-center">
                    <FileText className="h-12 w-12 mx-auto mb-2 text-primary/70" />
                    <h3 className="text-lg font-bold mb-1">Policy NFT</h3>
                    <p className="text-sm text-muted-foreground">ID: {policyDetails.id}</p>
                    <div className="mt-3 flex flex-col gap-1 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Service:</span>
                        <span>{getServiceName(policyDetails.service)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Coverage:</span>
                        <span>${policyDetails.coverage}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Premium:</span>
                        <span>${policyDetails.premium}</span>
                      </div>
                      <div className="flex justify-between font-medium">
                        <span>Total:</span>
                        <span>${policyDetails.total}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  By confirming this purchase, you agree to the terms and conditions of the insurance policy. Your payment will be processed on the blockchain and your Policy NFT will be minted to your wallet.
                </p>
              </>
            )}
          </div>
          <DialogFooter className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setShowConfirmation(false)}>
              Cancel
            </Button>
            <Button onClick={confirmPurchase}>
              Confirm Purchase
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BlockchainInsurance;


import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Check, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

const BlockchainInsurance = () => {
  const navigate = useNavigate();

  return (
    <div className="container mx-auto p-4">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back
      </Button>

      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">Blockchain Insurance</h1>
          </div>

          <p className="text-muted-foreground mb-6">
            Protect your digital assets with our decentralized insurance solution powered by smart contracts.
            Get instant, automated payouts when covered events occur.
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
                  <span>Exchange hacks or breaches</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Protocol insolvency protection</span>
                </li>
              </ul>
            </Card>

            <Card className="p-4">
              <h3 className="font-semibold mb-4">Key Features</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Instant payouts via smart contracts</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Fully decentralized coverage</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Transparent claim processing</span>
                </li>
              </ul>
            </Card>
          </div>

          <div className="bg-muted p-4 rounded-lg mb-8">
            <h3 className="font-semibold mb-2">How It Works</h3>
            <ol className="space-y-2 list-decimal list-inside text-muted-foreground">
              <li>Select which assets to insure (BTC, ETH, SOL, etc.)</li>
              <li>Smart contract locks premium payments</li>
              <li>Coverage is automatically adjusted based on asset value</li>
              <li>If a covered event occurs, payouts are triggered automatically</li>
            </ol>
          </div>

          <Button className="w-full md:w-auto" size="lg">
            Get Blockchain Insurance
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default BlockchainInsurance;

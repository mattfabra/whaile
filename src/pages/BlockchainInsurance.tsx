import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Check, ArrowLeft, AlertCircle } from "lucide-react";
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

const BlockchainInsurance = () => {
  const navigate = useNavigate();
  const [selectedService, setSelectedService] = useState("");
  const [coverage, setCoverage] = useState("");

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
                <Select onValueChange={setSelectedService}>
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
                  <span className="font-medium">$25.00</span>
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
                    <span className="font-medium">$32.50</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <AlertCircle className="h-4 w-4" />
                <span>Premium is locked in a smart contract and automatically released upon claim verification by oracles</span>
              </div>

              <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" size="lg">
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
    </div>
  );
};

export default BlockchainInsurance;

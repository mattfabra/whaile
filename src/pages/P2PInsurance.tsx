
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Users, Check, ArrowLeft, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";

const P2PInsurance = () => {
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
            <Users className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold">P2P Insurance</h1>
          </div>

          <p className="text-muted-foreground mb-6">
            Join our community-based protection model where users collectively contribute to a shared insurance pool.
            Claims are approved through a decentralized governance system.
          </p>

          <div className="grid gap-6 md:grid-cols-2 mb-8">
            <Card className="p-4">
              <h3 className="font-semibold mb-4">What's Covered</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Exchange insolvencies</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Lost private keys (if registered)</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Trading-related risks</span>
                </li>
              </ul>
            </Card>

            <Card className="p-4">
              <h3 className="font-semibold mb-4">Key Features</h3>
              <ul className="space-y-3">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Lower cost peer-funded insurance</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Fair governance voting system</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-success" />
                  <span>Earn yield by providing liquidity</span>
                </li>
              </ul>
            </Card>
          </div>

          <div className="bg-muted p-4 rounded-lg mb-8">
            <h3 className="font-semibold mb-2">How It Works</h3>
            <ol className="space-y-2 list-decimal list-inside text-muted-foreground">
              <li>Stake your crypto in the decentralized insurance pool</li>
              <li>Governance members vote on claim legitimacy</li>
              <li>Approved claims are paid from the shared pool</li>
              <li>Earn rewards for providing liquidity to the pool</li>
            </ol>
          </div>

          <Button className="w-full md:w-auto" size="lg" variant="secondary">
            Join P2P Insurance Pool
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default P2PInsurance;

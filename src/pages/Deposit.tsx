import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { ArrowLeft, QrCode, Building, CreditCard, RefreshCw, ArrowDownUp, ArrowUpFromLine, ArrowDownFromLine } from "lucide-react";
import { useNavigate } from "react-router-dom";

const DepositPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <Card className="p-4 md:p-6">
          <h1 className="text-2xl md:text-3xl font-bold mb-4">📥 Transfer Funds</h1>
          <p className="text-sm text-muted-foreground mb-6">
            Choose your preferred method to transfer funds securely in your WhAiLe account. 
            Instant processing for crypto transfers, and multiple fiat options available!
          </p>

          <Tabs defaultValue="receive" className="w-full">
            <TabsList className="grid w-full grid-cols-5 mb-6 bg-transparent">
              {[
                { value: 'receive', icon: ArrowDownFromLine, label: 'Receive' },
                { value: 'send', icon: ArrowUpFromLine, label: 'Send' },
                { value: 'bank', icon: Building, label: 'Bank' },
                { value: 'card', icon: CreditCard, label: 'Card' },
                { value: 'other', icon: RefreshCw, label: 'Others' }
              ].map(({ value, icon: Icon, label }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="flex flex-col items-center gap-2 py-3 px-2 transition-colors"
                >
                  <Icon className="h-5 w-5" />
                  <span className="text-xs">{label}</span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="receive">
              <div className="space-y-6">
                <div className="flex justify-center">
                  <div className="bg-muted p-8 rounded-lg">
                    <QrCode className="h-32 w-32" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Receive Address</label>
                  <div className="flex gap-2">
                    <Input value="0x1234...5678" readOnly />
                    <Button variant="outline">Copy</Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Only send supported assets to this address. Funds will be available after network confirmations.
                  </p>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="send">
              <div className="space-y-6">
                <Card className="p-4">
                  <h3 className="font-semibold mb-4">Send Crypto</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Asset</label>
                      <select className="w-full mt-1 p-2 rounded-md border">
                        <option>Bitcoin (BTC)</option>
                        <option>Ethereum (ETH)</option>
                        <option>USDT</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Recipient Address</label>
                      <Input placeholder="Enter recipient's address" className="mt-1" />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Amount</label>
                      <Input type="number" placeholder="0.00" className="mt-1" />
                    </div>
                    <Button className="w-full">Send</Button>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="bank">
              <div className="space-y-6">
                <Card className="p-4">
                  <h3 className="font-semibold mb-4">Bank Transfer Details</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      <p className="text-sm text-muted-foreground">Bank Name</p>
                      <p className="text-sm font-medium">Whale Bank</p>
                      <p className="text-sm text-muted-foreground">Account Number</p>
                      <p className="text-sm font-medium">1234-5678-9012</p>
                      <p className="text-sm text-muted-foreground">PIX Key</p>
                      <p className="text-sm font-medium">whale@exchange.com</p>
                    </div>
                  </div>
                </Card>
                <Button variant="outline" className="w-full">Upload Payment Proof</Button>
                <p className="text-sm text-muted-foreground text-center">
                  Bank transfers may take up to 48 hours. PIX transfers are instant.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="card">
              <div className="space-y-6">
                <div className="grid gap-4">
                  <Input placeholder="Card Number" />
                  <div className="grid grid-cols-2 gap-4">
                    <Input placeholder="MM/YY" />
                    <Input placeholder="CVV" />
                  </div>
                  <Input placeholder="Name on Card" />
                </div>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="text-sm font-medium mb-2">Fee Breakdown</p>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Processing Fee</span>
                      <span>2.5%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Network Fee</span>
                      <span>$1.00</span>
                    </div>
                  </div>
                </div>
                <Button className="w-full">Deposit with Card</Button>
              </div>
            </TabsContent>

            <TabsContent value="other">
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                <Button variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
                  <img src="/mercadopago.png" alt="Mercado Pago" className="h-8" />
                  <span className="text-sm">Mercado Pago</span>
                </Button>
                <Button variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
                  <img src="/paypal.png" alt="PayPal" className="h-8" />
                  <span className="text-sm">PayPal</span>
                </Button>
                <Button variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
                  <img src="/applepay.png" alt="Apple Pay" className="h-8" />
                  <span className="text-sm">Apple Pay</span>
                </Button>
                <Button variant="outline" className="h-24 flex flex-col items-center justify-center gap-2">
                  <img src="/stripe.png" alt="Stripe" className="h-8" />
                  <span className="text-sm">Stripe</span>
                </Button>
              </div>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
};

export default DepositPage;

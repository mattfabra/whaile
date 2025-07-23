import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Users, Shield, Check, Clock, X, Plus } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';

interface PendingTransaction {
  id: string;
  type: 'transfer' | 'swap' | 'stake';
  amount: number;
  crypto: string;
  recipient?: string;
  confirmations: number;
  required: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
}

export const MultiSigWallet: React.FC = () => {
  const [signers, setSigners] = useState([
    { address: '0x1234...5678', name: 'Primary Account', confirmed: true },
    { address: '0x8765...4321', name: 'Secondary Account', confirmed: true },
    { address: '0xabcd...efgh', name: 'Recovery Account', confirmed: false }
  ]);
  const [newSignerAddress, setNewSignerAddress] = useState('');
  const [requiredSignatures, setRequiredSignatures] = useState(2);
  const [pendingTransactions] = useState<PendingTransaction[]>([
    {
      id: '1',
      type: 'transfer',
      amount: 1.5,
      crypto: 'ETH',
      recipient: '0x9999...1111',
      confirmations: 1,
      required: 2,
      status: 'pending',
      createdAt: new Date()
    },
    {
      id: '2',
      type: 'swap',
      amount: 1000,
      crypto: 'USDT',
      confirmations: 2,
      required: 2,
      status: 'approved',
      createdAt: new Date(Date.now() - 3600000)
    }
  ]);
  const { toast } = useToast();

  const handleAddSigner = () => {
    if (!newSignerAddress) return;
    
    const newSigner = {
      address: newSignerAddress,
      name: `Signer ${signers.length + 1}`,
      confirmed: false
    };
    
    setSigners([...signers, newSigner]);
    setNewSignerAddress('');
    
    toast({
      title: "Signer Added",
      description: "New signer requires confirmation from existing signers",
    });
  };

  const handleConfirmTransaction = (transactionId: string) => {
    toast({
      title: "Transaction Confirmed",
      description: "Your confirmation has been recorded",
    });
  };

  const handleRejectTransaction = (transactionId: string) => {
    toast({
      title: "Transaction Rejected",
      description: "Transaction has been rejected",
      variant: "destructive"
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'approved':
        return <Check className="h-4 w-4 text-green-500" />;
      case 'rejected':
        return <X className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Multi-Sig Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Multi-Signature Wallet
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{signers.filter(s => s.confirmed).length}</div>
              <div className="text-sm text-muted-foreground">Active Signers</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{requiredSignatures}</div>
              <div className="text-sm text-muted-foreground">Required Signatures</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{pendingTransactions.filter(t => t.status === 'pending').length}</div>
              <div className="text-sm text-muted-foreground">Pending Approvals</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Signers Management */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Authorized Signers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {signers.map((signer, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <div className="font-medium">{signer.name}</div>
                  <div className="text-sm text-muted-foreground">{signer.address}</div>
                </div>
                <Badge variant={signer.confirmed ? "default" : "secondary"}>
                  {signer.confirmed ? "Confirmed" : "Pending"}
                </Badge>
              </div>
            ))}
            
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add New Signer
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Signer</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input
                    placeholder="Enter wallet address"
                    value={newSignerAddress}
                    onChange={(e) => setNewSignerAddress(e.target.value)}
                  />
                  <Button onClick={handleAddSigner} className="w-full">
                    Add Signer
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Pending Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Pending Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {pendingTransactions.map((tx) => (
              <div key={tx.id} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getStatusIcon(tx.status)}
                    <span className="font-medium capitalize">{tx.type}</span>
                    <Badge variant="outline">
                      {tx.confirmations}/{tx.required} confirmations
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {tx.createdAt.toLocaleDateString()}
                  </div>
                </div>
                
                <div className="text-sm space-y-1">
                  <div>Amount: {tx.amount} {tx.crypto}</div>
                  {tx.recipient && <div>To: {tx.recipient}</div>}
                </div>
                
                {tx.status === 'pending' && (
                  <div className="flex gap-2 mt-3">
                    <Button 
                      size="sm" 
                      onClick={() => handleConfirmTransaction(tx.id)}
                      className="flex-1"
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Confirm
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive"
                      onClick={() => handleRejectTransaction(tx.id)}
                      className="flex-1"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
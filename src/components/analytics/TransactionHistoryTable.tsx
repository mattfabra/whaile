import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useWallet } from "@/contexts/WalletContext";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { ArrowUpRight, ArrowDownRight, Repeat } from "lucide-react";

export const TransactionHistoryTable = () => {
  const { transactions } = useWallet();

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'buy':
        return <ArrowDownRight className="w-4 h-4 text-success" />;
      case 'sell':
        return <ArrowUpRight className="w-4 h-4 text-destructive" />;
      case 'swap':
        return <Repeat className="w-4 h-4 text-primary" />;
      default:
        return null;
    }
  };

  const getTypeBadge = (type: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      buy: "default",
      sell: "destructive",
      swap: "secondary",
    };
    return variants[type] || "outline";
  };

  // Sort transactions by date (most recent first)
  const sortedTransactions = [...transactions].sort((a, b) => 
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4">Transaction History</h3>
      
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Asset</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Price</TableHead>
              <TableHead className="text-right">Total Value</TableHead>
              <TableHead className="text-right">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTransactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No transactions yet
                </TableCell>
              </TableRow>
            ) : (
              sortedTransactions.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getTypeIcon(tx.type)}
                      <Badge variant={getTypeBadge(tx.type)}>
                        {tx.type.toUpperCase()}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{tx.asset}</TableCell>
                  <TableCell className="text-right">
                    {formatCurrency(tx.amount, 6)}
                  </TableCell>
                  <TableCell className="text-right">
                    ${formatCurrency(tx.price || 0)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    ${formatCurrency(tx.amount * (tx.price || 0))}
                  </TableCell>
                  <TableCell className="text-right text-sm text-muted-foreground">
                    {new Date(tx.timestamp).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  );
};

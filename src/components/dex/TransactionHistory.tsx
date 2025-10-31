import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Download, Search, Filter } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency } from "@/utils/cryptoFormatters";
import { toast } from "sonner";

interface Transaction {
  id: string;
  transaction_type: string;
  from_asset: string;
  to_asset: string;
  from_amount: number;
  to_amount: number;
  status: string;
  created_at: string;
  tx_hash?: string;
}

export const TransactionHistory: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [page, setPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      let query = supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .in('transaction_type', ['swap', 'add_liquidity', 'remove_liquidity'])
        .order('created_at', { ascending: false });

      if (filterType !== 'all') {
        query = query.eq('transaction_type', filterType as any);
      }

      const { data, error } = await query;

      if (error) throw error;
      setTransactions(data || []);
    } catch (error) {
      console.error('Error loading transactions:', error);
      toast.error('Failed to load transaction history');
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Type', 'From', 'To', 'Amount In', 'Amount Out', 'Status'];
    const rows = filteredTransactions.map(tx => [
      new Date(tx.created_at).toLocaleString(),
      tx.transaction_type,
      tx.from_asset || '-',
      tx.to_asset || '-',
      tx.from_amount?.toString() || '-',
      tx.to_amount?.toString() || '-',
      tx.status
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dex-transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    
    toast.success('Transactions exported successfully');
  };

  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch = 
      tx.from_asset?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.to_asset?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.tx_hash?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const paginatedTransactions = filteredTransactions.slice(
    (page - 1) * itemsPerPage,
    page * itemsPerPage
  );

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'default';
      case 'pending': return 'secondary';
      case 'failed': return 'destructive';
      default: return 'outline';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'swap': return 'Swap';
      case 'add_liquidity': return 'Add Liquidity';
      case 'remove_liquidity': return 'Remove Liquidity';
      default: return type;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Transaction History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-muted animate-pulse rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <CardTitle>Transaction History</CardTitle>
          <Button onClick={exportToCSV} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by asset or tx hash..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filterType} onValueChange={(value) => {
            setFilterType(value);
            setPage(1);
          }}>
            <SelectTrigger className="w-[180px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="swap">Swaps</SelectItem>
              <SelectItem value="add_liquidity">Add Liquidity</SelectItem>
              <SelectItem value="remove_liquidity">Remove Liquidity</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Transactions List */}
        {paginatedTransactions.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No transactions found</p>
            <p className="text-sm mt-2">Your DEX transactions will appear here</p>
          </div>
        ) : (
          <div className="space-y-3">
            {paginatedTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="outline">{getTypeLabel(tx.transaction_type)}</Badge>
                    <Badge variant={getStatusColor(tx.status)}>{tx.status}</Badge>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium">{tx.from_asset || 'N/A'}</span>
                    {tx.to_asset && (
                      <>
                        <ArrowRight className="h-4 w-4" />
                        <span className="font-medium">{tx.to_asset}</span>
                      </>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {new Date(tx.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="text-right mt-2 sm:mt-0">
                  <div className="font-medium">
                    {formatCurrency(tx.from_amount)} {tx.from_asset}
                  </div>
                  {tx.to_amount && (
                    <div className="text-sm text-muted-foreground">
                      → {formatCurrency(tx.to_amount)} {tx.to_asset}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <span className="flex items-center px-4 text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

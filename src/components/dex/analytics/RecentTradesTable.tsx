import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/utils/cryptoFormatters';

interface Trade {
  id: string;
  from_asset: string;
  to_asset: string;
  from_amount: number;
  to_amount: number;
  created_at: string;
  tx_hash?: string;
}

export const RecentTradesTable: React.FC = () => {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecentTrades();
    
    // Set up real-time subscription
    const channel = supabase
      .channel('recent-trades')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'transactions',
          filter: 'transaction_type=eq.swap'
        },
        (payload) => {
          setTrades(prev => [payload.new as Trade, ...prev].slice(0, 10));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadRecentTrades = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('id, from_asset, to_asset, from_amount, to_amount, created_at, tx_hash')
        .eq('transaction_type', 'swap')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setTrades(data || []);
    } catch (error) {
      console.error('Error loading recent trades:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTimeAgo = (dateString: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
    
    if (seconds < 60) return `${seconds}s ago`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Trades</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-12 bg-muted animate-pulse rounded" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Recent Trades</span>
          <Badge variant="outline" className="animate-pulse">
            Live
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Trade</TableHead>
              <TableHead className="text-right">Amount In</TableHead>
              <TableHead className="text-right">Amount Out</TableHead>
              <TableHead className="text-right">Time</TableHead>
              <TableHead className="text-right">Tx</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {trades.map((trade) => (
              <TableRow key={trade.id}>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{trade.from_asset}</span>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{trade.to_asset}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(trade.from_amount)} {trade.from_asset}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(trade.to_amount)} {trade.to_asset}
                </TableCell>
                <TableCell className="text-right text-muted-foreground text-sm">
                  {getTimeAgo(trade.created_at)}
                </TableCell>
                <TableCell className="text-right">
                  {trade.tx_hash && (
                    <a 
                      href={`#`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {trades.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No recent trades
          </div>
        )}
      </CardContent>
    </Card>
  );
};

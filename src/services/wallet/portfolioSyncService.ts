import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export class PortfolioSyncService {
  private static instance: PortfolioSyncService;
  private syncQueue: Array<() => Promise<void>> = [];
  private isProcessing = false;

  static getInstance() {
    if (!this.instance) {
      this.instance = new PortfolioSyncService();
    }
    return this.instance;
  }

  // Sync asset to database
  async syncAsset(asset: any) {
    return this.addToQueue(async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase.from('positions').upsert({
          user_id: user.id,
          asset_symbol: asset.symbol,
          amount: asset.amount,
          initial_value: asset.value,
          current_value: asset.value,
          position_type: 'liquidity',
          is_active: asset.amount > 0
        });

        console.log(`Asset ${asset.symbol} synced to database`);
      } catch (error) {
        console.error('Error syncing asset:', error);
      }
    });
  }

  // Sync transaction to database
  async syncTransaction(transaction: any) {
    return this.addToQueue(async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase.from('transactions').insert({
          user_id: user.id,
          transaction_type: transaction.type,
          from_asset: transaction.fromAsset,
          to_asset: transaction.toAsset,
          from_amount: transaction.fromAmount,
          to_amount: transaction.toAmount,
          status: 'confirmed',
          metadata: {
            wallet_transaction: true,
            alfred_initiated: transaction.alfredInitiated || false
          }
        });

        console.log('Transaction synced to database');
      } catch (error) {
        console.error('Error syncing transaction:', error);
      }
    });
  }

  // Sync lending position
  async syncLendingPosition(position: any) {
    return this.addToQueue(async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase.from('positions').upsert({
          user_id: user.id,
          asset_symbol: position.asset,
          amount: position.amount,
          initial_value: position.currentValue,
          current_value: position.currentValue,
          position_type: 'lending',
          apy: position.apr,
          is_active: true
        });

        console.log(`Lending position ${position.asset} synced`);
      } catch (error) {
        console.error('Error syncing lending position:', error);
      }
    });
  }

  // Sync staking position
  async syncStakingPosition(position: any) {
    return this.addToQueue(async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        await supabase.from('positions').upsert({
          user_id: user.id,
          asset_symbol: position.asset,
          amount: position.amount,
          initial_value: position.currentValue,
          current_value: position.currentValue,
          position_type: 'staking',
          apy: position.apy,
          is_active: true
        });

        console.log(`Staking position ${position.asset} synced`);
      } catch (error) {
        console.error('Error syncing staking position:', error);
      }
    });
  }

  // Track analytics event
  async trackEvent(eventName: string, eventData: any = {}) {
    return this.addToQueue(async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        await supabase.from('analytics').insert({
          user_id: user?.id || null,
          event_name: eventName,
          event_data: eventData,
          session_id: sessionStorage.getItem('session_id') || null,
          user_agent: navigator.userAgent,
          ip_address: null // Will be populated by server
        });

        console.log(`Analytics event ${eventName} tracked`);
      } catch (error) {
        console.error('Error tracking analytics:', error);
      }
    });
  }

  // Add operation to sync queue
  private async addToQueue(operation: () => Promise<void>) {
    this.syncQueue.push(operation);
    if (!this.isProcessing) {
      this.processQueue();
    }
  }

  // Process sync queue
  private async processQueue() {
    if (this.isProcessing || this.syncQueue.length === 0) return;

    this.isProcessing = true;
    
    while (this.syncQueue.length > 0) {
      const operation = this.syncQueue.shift();
      if (operation) {
        try {
          await operation();
        } catch (error) {
          console.error('Error processing sync operation:', error);
        }
      }
    }

    this.isProcessing = false;
  }

  // Bulk sync all portfolio data
  async bulkSync(portfolioData: {
    assets: any[];
    lendingPositions: any[];
    stakingPositions: any[];
    transactions: any[];
  }) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Sync all data in parallel
      await Promise.all([
        ...portfolioData.assets.map(asset => this.syncAsset(asset)),
        ...portfolioData.lendingPositions.map(pos => this.syncLendingPosition(pos)),
        ...portfolioData.stakingPositions.map(pos => this.syncStakingPosition(pos)),
        ...portfolioData.transactions.slice(-10).map(tx => this.syncTransaction(tx)) // Last 10 transactions
      ]);

      await this.trackEvent('portfolio_bulk_sync', {
        assets_count: portfolioData.assets.length,
        lending_positions: portfolioData.lendingPositions.length,
        staking_positions: portfolioData.stakingPositions.length,
        transactions_synced: Math.min(10, portfolioData.transactions.length)
      });

      toast.success('Portfolio sincronizado com sucesso!');
      console.log('Bulk portfolio sync completed');
    } catch (error) {
      console.error('Error in bulk sync:', error);
      toast.error('Erro ao sincronizar portfolio');
    }
  }
}

export const portfolioSync = PortfolioSyncService.getInstance();
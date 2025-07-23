export interface SmartAlert {
  id: string;
  type: 'price' | 'portfolio' | 'defi' | 'news' | 'liquidation' | 'opportunity';
  title: string;
  message: string;
  asset?: string;
  threshold?: number;
  currentValue?: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
  isRead: boolean;
  actionable: boolean;
  actionUrl?: string;
}

export interface AlertRule {
  id: string;
  name: string;
  type: SmartAlert['type'];
  conditions: {
    asset?: string;
    operator: 'above' | 'below' | 'change_percent';
    value: number;
    timeframe?: '1h' | '24h' | '7d' | '30d';
  };
  isActive: boolean;
  lastTriggered?: Date;
}

export class SmartAlerts {
  private static alerts: SmartAlert[] = [];
  private static rules: AlertRule[] = [
    {
      id: 'rule-1',
      name: 'Bitcoin Price Alert',
      type: 'price',
      conditions: {
        asset: 'BTC',
        operator: 'above',
        value: 50000
      },
      isActive: true
    },
    {
      id: 'rule-2',
      name: 'Portfolio Loss Alert',
      type: 'portfolio',
      conditions: {
        operator: 'below',
        value: -10,
        timeframe: '24h'
      },
      isActive: true
    }
  ];

  static generateAlerts(assets: any[], portfolioChange: number): SmartAlert[] {
    const newAlerts: SmartAlert[] = [];

    // Price alerts
    assets.forEach(asset => {
      if (asset.symbol === 'BTC' && asset.currentPrice > 45000 && Math.random() > 0.8) {
        newAlerts.push({
          id: `alert-${Date.now()}-${asset.symbol}`,
          type: 'price',
          title: `${asset.symbol} Price Alert`,
          message: `${asset.symbol} has reached $${asset.currentPrice.toFixed(2)}`,
          asset: asset.symbol,
          currentValue: asset.currentPrice,
          severity: 'medium',
          timestamp: new Date(),
          isRead: false,
          actionable: true,
          actionUrl: `/trading?asset=${asset.symbol}`
        });
      }
    });

    // Portfolio alerts
    if (portfolioChange < -5 && Math.random() > 0.7) {
      newAlerts.push({
        id: `alert-${Date.now()}-portfolio`,
        type: 'portfolio',
        title: 'Portfolio Decline Alert',
        message: `Your portfolio is down ${Math.abs(portfolioChange).toFixed(1)}% in the last 24h`,
        currentValue: portfolioChange,
        severity: portfolioChange < -15 ? 'high' : 'medium',
        timestamp: new Date(),
        isRead: false,
        actionable: true,
        actionUrl: '/analytics'
      });
    }

    // DeFi opportunity alerts
    if (Math.random() > 0.85) {
      newAlerts.push({
        id: `alert-${Date.now()}-defi`,
        type: 'defi',
        title: 'High Yield Opportunity',
        message: 'New liquidity pool offering 45% APY with low impermanent loss risk',
        severity: 'medium',
        timestamp: new Date(),
        isRead: false,
        actionable: true,
        actionUrl: '/dex'
      });
    }

    // Liquidation alerts
    const hasLeveragePositions = assets.some(asset => asset.leveraged);
    if (hasLeveragePositions && Math.random() > 0.9) {
      newAlerts.push({
        id: `alert-${Date.now()}-liquidation`,
        type: 'liquidation',
        title: 'Liquidation Risk Warning',
        message: 'Your leveraged ETH position is approaching liquidation threshold',
        asset: 'ETH',
        severity: 'critical',
        timestamp: new Date(),
        isRead: false,
        actionable: true,
        actionUrl: '/lending'
      });
    }

    this.alerts = [...newAlerts, ...this.alerts].slice(0, 50); // Keep last 50 alerts
    return this.alerts;
  }

  static getActiveAlerts(): SmartAlert[] {
    return this.alerts.filter(alert => !alert.isRead);
  }

  static getAllAlerts(): SmartAlert[] {
    return this.alerts;
  }

  static markAsRead(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.isRead = true;
      return true;
    }
    return false;
  }

  static markAllAsRead(): void {
    this.alerts.forEach(alert => alert.isRead = true);
  }

  static getAlertRules(): AlertRule[] {
    return this.rules;
  }

  static createAlertRule(rule: Omit<AlertRule, 'id'>): string {
    const newRule: AlertRule = {
      ...rule,
      id: `rule-${Date.now()}`
    };
    this.rules.push(newRule);
    return newRule.id;
  }

  static updateAlertRule(ruleId: string, updates: Partial<AlertRule>): boolean {
    const rule = this.rules.find(r => r.id === ruleId);
    if (rule) {
      Object.assign(rule, updates);
      return true;
    }
    return false;
  }

  static deleteAlertRule(ruleId: string): boolean {
    const index = this.rules.findIndex(r => r.id === ruleId);
    if (index !== -1) {
      this.rules.splice(index, 1);
      return true;
    }
    return false;
  }

  static getNotificationCount(): number {
    return this.alerts.filter(alert => !alert.isRead).length;
  }
}
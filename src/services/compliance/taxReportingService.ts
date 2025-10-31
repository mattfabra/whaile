/**
 * Tax Reporting Service
 * Calculates tax obligations and generates reports for crypto transactions
 */

export interface TaxTransaction {
  id: string;
  date: Date;
  type: 'buy' | 'sell' | 'swap' | 'stake' | 'unstake' | 'mining_reward' | 'transfer_in' | 'transfer_out';
  asset: string;
  amount: number;
  costBasis: number;
  fairMarketValue: number;
  fee: number;
  notes?: string;
}

export interface TaxReport {
  year: number;
  userId: string;
  totalGains: number;
  totalLosses: number;
  netGains: number;
  shortTermGains: number;
  longTermGains: number;
  miningIncome: number;
  stakingIncome: number;
  transactions: TaxTransaction[];
  generatedAt: Date;
}

export interface TaxSummary {
  period: string;
  totalTransactions: number;
  taxableGains: number;
  taxableLosses: number;
  netTaxableAmount: number;
  estimatedTax: number;
  currency: string;
}

class TaxReportingService {
  // Tax rates by country (simplified)
  private taxRates = {
    US: {
      shortTerm: 0.37,  // Max federal rate
      longTerm: 0.20    // Long-term capital gains
    },
    UK: {
      capitalGains: 0.20
    },
    EU: {
      default: 0.25
    }
  };

  /**
   * Calculate capital gains/losses for a transaction
   */
  calculateCapitalGains(transaction: TaxTransaction): {
    gain: number;
    isShortTerm: boolean;
  } {
    const gain = transaction.fairMarketValue - transaction.costBasis - transaction.fee;
    
    // Determine if short-term (< 1 year) or long-term
    const holdingPeriod = Date.now() - transaction.date.getTime();
    const isShortTerm = holdingPeriod < 365 * 24 * 60 * 60 * 1000;
    
    return { gain, isShortTerm };
  }

  /**
   * Generate tax report for a specific year
   */
  async generateAnnualReport(
    userId: string,
    year: number,
    transactions: TaxTransaction[]
  ): Promise<TaxReport> {
    let totalGains = 0;
    let totalLosses = 0;
    let shortTermGains = 0;
    let longTermGains = 0;
    let miningIncome = 0;
    let stakingIncome = 0;

    // Filter transactions for the specified year
    const yearTransactions = transactions.filter(tx => {
      const txYear = tx.date.getFullYear();
      return txYear === year;
    });

    // Calculate gains/losses for each transaction
    yearTransactions.forEach(tx => {
      if (tx.type === 'mining_reward') {
        miningIncome += tx.fairMarketValue;
      } else if (tx.type === 'stake') {
        stakingIncome += tx.fairMarketValue;
      } else if (tx.type === 'sell' || tx.type === 'swap') {
        const { gain, isShortTerm } = this.calculateCapitalGains(tx);
        
        if (gain > 0) {
          totalGains += gain;
          if (isShortTerm) {
            shortTermGains += gain;
          } else {
            longTermGains += gain;
          }
        } else {
          totalLosses += Math.abs(gain);
        }
      }
    });

    const netGains = totalGains - totalLosses;

    return {
      year,
      userId,
      totalGains,
      totalLosses,
      netGains,
      shortTermGains,
      longTermGains,
      miningIncome,
      stakingIncome,
      transactions: yearTransactions,
      generatedAt: new Date()
    };
  }

  /**
   * Calculate estimated tax liability
   */
  calculateTaxLiability(
    report: TaxReport,
    country: 'US' | 'UK' | 'EU' = 'US'
  ): number {
    let totalTax = 0;

    if (country === 'US') {
      // Short-term gains taxed as ordinary income
      totalTax += report.shortTermGains * this.taxRates.US.shortTerm;
      
      // Long-term gains taxed at lower rate
      totalTax += report.longTermGains * this.taxRates.US.longTerm;
      
      // Mining and staking income taxed as ordinary income
      totalTax += (report.miningIncome + report.stakingIncome) * this.taxRates.US.shortTerm;
    } else if (country === 'UK') {
      totalTax += report.netGains * this.taxRates.UK.capitalGains;
    } else {
      totalTax += report.netGains * this.taxRates.EU.default;
    }

    return Math.max(0, totalTax);
  }

  /**
   * Generate tax summary for a period
   */
  generateTaxSummary(
    transactions: TaxTransaction[],
    startDate: Date,
    endDate: Date
  ): TaxSummary {
    const periodTransactions = transactions.filter(tx => 
      tx.date >= startDate && tx.date <= endDate
    );

    let taxableGains = 0;
    let taxableLosses = 0;

    periodTransactions.forEach(tx => {
      if (tx.type === 'sell' || tx.type === 'swap') {
        const { gain } = this.calculateCapitalGains(tx);
        if (gain > 0) {
          taxableGains += gain;
        } else {
          taxableLosses += Math.abs(gain);
        }
      } else if (tx.type === 'mining_reward' || tx.type === 'stake') {
        taxableGains += tx.fairMarketValue;
      }
    });

    const netTaxableAmount = taxableGains - taxableLosses;
    const estimatedTax = this.calculateTaxLiability(
      {
        year: startDate.getFullYear(),
        userId: '',
        totalGains: taxableGains,
        totalLosses: taxableLosses,
        netGains: netTaxableAmount,
        shortTermGains: taxableGains * 0.6, // Estimate
        longTermGains: taxableGains * 0.4,
        miningIncome: 0,
        stakingIncome: 0,
        transactions: periodTransactions,
        generatedAt: new Date()
      },
      'US'
    );

    return {
      period: `${startDate.toISOString().split('T')[0]} to ${endDate.toISOString().split('T')[0]}`,
      totalTransactions: periodTransactions.length,
      taxableGains,
      taxableLosses,
      netTaxableAmount,
      estimatedTax,
      currency: 'USD'
    };
  }

  /**
   * Export report to CSV format
   */
  exportToCSV(report: TaxReport): string {
    const headers = [
      'Date',
      'Type',
      'Asset',
      'Amount',
      'Cost Basis',
      'Fair Market Value',
      'Fee',
      'Gain/Loss',
      'Notes'
    ].join(',');

    const rows = report.transactions.map(tx => {
      const { gain } = this.calculateCapitalGains(tx);
      return [
        tx.date.toISOString().split('T')[0],
        tx.type,
        tx.asset,
        tx.amount,
        tx.costBasis,
        tx.fairMarketValue,
        tx.fee,
        gain.toFixed(2),
        tx.notes || ''
      ].join(',');
    });

    return [headers, ...rows].join('\n');
  }

  /**
   * Get tax form data (IRS Form 8949 equivalent)
   */
  getTaxFormData(report: TaxReport): any {
    return {
      form: '8949',
      year: report.year,
      shortTermTransactions: report.transactions.filter(tx => {
        const { isShortTerm } = this.calculateCapitalGains(tx);
        return isShortTerm && (tx.type === 'sell' || tx.type === 'swap');
      }),
      longTermTransactions: report.transactions.filter(tx => {
        const { isShortTerm } = this.calculateCapitalGains(tx);
        return !isShortTerm && (tx.type === 'sell' || tx.type === 'swap');
      }),
      totalShortTermGains: report.shortTermGains,
      totalLongTermGains: report.longTermGains,
      otherIncome: report.miningIncome + report.stakingIncome
    };
  }
}

export const taxReportingService = new TaxReportingService();

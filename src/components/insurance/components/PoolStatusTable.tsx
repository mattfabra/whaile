
import React from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { InsurancePool } from '@/services/insurance/types';

interface PoolStatusTableProps {
  pools: InsurancePool[];
  loading: boolean;
}

export const PoolStatusTable: React.FC<PoolStatusTableProps> = ({ pools, loading }) => {
  if (loading) {
    return (
      <div className="flex justify-center items-center h-48">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (pools.length === 0) {
    return (
      <div className="text-center p-6 sm:p-8 border rounded-lg bg-muted/10">
        <p className="text-muted-foreground text-sm">Nenhum pool de seguro disponível no momento.</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="rounded-md border overflow-x-auto">
        <Table className="min-w-[600px]">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[140px] sm:w-[180px] text-xs sm:text-sm">Pool</TableHead>
              <TableHead className="text-right text-xs sm:text-sm">Liquidez</TableHead>
              <TableHead className="text-right text-xs sm:text-sm">APY</TableHead>
              <TableHead className="text-right text-xs sm:text-sm hidden sm:table-cell">Contrib.</TableHead>
              <TableHead className="text-right text-xs sm:text-sm">Cobertura</TableHead>
              <TableHead className="text-right text-xs sm:text-sm">Risco</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pools.map((pool) => (
              <TableRow key={pool.id}>
                <TableCell className="font-medium text-xs sm:text-sm p-2 sm:p-4">
                  <div className="truncate max-w-[120px] sm:max-w-none" title={pool.name}>
                    {pool.name}
                  </div>
                </TableCell>
                <TableCell className="text-right text-xs sm:text-sm p-2 sm:p-4">
                  <div className="whitespace-nowrap">
                    ${pool.totalValue.toLocaleString()}
                  </div>
                </TableCell>
                <TableCell className="text-right text-xs sm:text-sm p-2 sm:p-4">
                  {pool.averageAPY.toFixed(1)}%
                </TableCell>
                <TableCell className="text-right text-xs sm:text-sm p-2 sm:p-4 hidden sm:table-cell">
                  {pool.activeContributors}
                </TableCell>
                <TableCell className="text-right text-xs sm:text-sm p-2 sm:p-4">
                  {pool.coverageRatio}%
                </TableCell>
                <TableCell className="text-right p-2 sm:p-4">
                  <RiskBadge score={pool.riskScore} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

const RiskBadge: React.FC<{ score: number }> = ({ score }) => {
  let color = 'bg-green-500';
  let text = 'Baixo';

  if (score >= 7) {
    color = 'bg-red-500';
    text = 'Alto';
  } else if (score >= 4) {
    color = 'bg-yellow-500';
    text = 'Médio';
  }

  return (
    <span className={`inline-flex items-center px-1.5 sm:px-2.5 py-0.5 rounded-full text-xs font-medium text-white ${color}`}>
      {text}
    </span>
  );
};

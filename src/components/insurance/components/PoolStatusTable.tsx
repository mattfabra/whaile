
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
      <div className="text-center p-8 border rounded-lg bg-muted/10">
        <p className="text-muted-foreground">Nenhum pool de seguro disponível no momento.</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[180px]">Pool</TableHead>
            <TableHead className="text-right">Liquidez Total</TableHead>
            <TableHead className="text-right">APY</TableHead>
            <TableHead className="text-right">Contribuintes</TableHead>
            <TableHead className="text-right">Cobertura</TableHead>
            <TableHead className="text-right">Risco</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pools.map((pool) => (
            <TableRow key={pool.id}>
              <TableCell className="font-medium">{pool.name}</TableCell>
              <TableCell className="text-right">${pool.totalValue.toLocaleString()}</TableCell>
              <TableCell className="text-right">{pool.averageAPY.toFixed(1)}%</TableCell>
              <TableCell className="text-right">{pool.activeContributors}</TableCell>
              <TableCell className="text-right">{pool.coverageRatio}%</TableCell>
              <TableCell className="text-right">
                <RiskBadge score={pool.riskScore} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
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
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium text-white ${color}`}>
      {text}
    </span>
  );
};

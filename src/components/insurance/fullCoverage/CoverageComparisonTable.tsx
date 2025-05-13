
import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Check, X, CreditCard, Plane, Lock, Building, KeyRound } from "lucide-react";

export function CoverageComparisonTable() {
  return (
    <div>
      <h3 className="font-medium mb-4">Comparativo de Coberturas</h3>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/3">Tipo de Cobertura</TableHead>
              <TableHead className="text-center">Blockchain</TableHead>
              <TableHead className="text-center">P2P</TableHead>
              <TableHead className="text-center bg-amber-500/10">Full Pack</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-blue-500" />
                <span>Smart Contracts</span>
              </TableCell>
              <TableCell className="text-center">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
              <TableCell className="text-center">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
              <TableCell className="text-center bg-amber-500/10">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="flex items-center gap-2">
                <Plane className="h-4 w-4 text-blue-500" />
                <span>Atrasos de Voo</span>
              </TableCell>
              <TableCell className="text-center">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
              <TableCell className="text-center">
                <X className="h-4 w-4 text-gray-300 mx-auto" />
              </TableCell>
              <TableCell className="text-center bg-amber-500/10">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="flex items-center gap-2">
                <Building className="h-4 w-4 text-indigo-500" />
                <span>Insolvências de Exchanges</span>
              </TableCell>
              <TableCell className="text-center">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
              <TableCell className="text-center">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
              <TableCell className="text-center bg-amber-500/10">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-indigo-500" />
                <span>Perda de Chaves Privadas</span>
              </TableCell>
              <TableCell className="text-center">
                <X className="h-4 w-4 text-gray-300 mx-auto" />
              </TableCell>
              <TableCell className="text-center">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
              <TableCell className="text-center bg-amber-500/10">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-indigo-500" />
                <span>Riscos de Trading</span>
              </TableCell>
              <TableCell className="text-center">
                <X className="h-4 w-4 text-gray-300 mx-auto" />
              </TableCell>
              <TableCell className="text-center">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
              <TableCell className="text-center bg-amber-500/10">
                <Check className="h-4 w-4 text-green-500 mx-auto" />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

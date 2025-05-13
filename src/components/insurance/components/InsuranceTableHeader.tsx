
import {
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";

export const InsuranceTableHeader = () => {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Tipo</TableHead>
        <TableHead>ID</TableHead>
        <TableHead>Cobertura</TableHead>
        <TableHead>Prêmio</TableHead>
        <TableHead>Período</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="text-right">Ações</TableHead>
      </TableRow>
    </TableHeader>
  );
};

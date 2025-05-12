
import {
  TableHeader,
  TableRow,
  TableHead,
} from "@/components/ui/table";

export const InsuranceTableHeader = () => {
  return (
    <TableHeader>
      <TableRow>
        <TableHead className="w-[80px]">Tipo</TableHead>
        <TableHead className="min-w-[120px]">ID</TableHead>
        <TableHead>Cobertura</TableHead>
        <TableHead>Prêmio</TableHead>
        <TableHead className="min-w-[100px]">Vigência</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="text-right">Ações</TableHead>
      </TableRow>
    </TableHeader>
  );
};

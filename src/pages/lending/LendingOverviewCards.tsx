
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface LendingOverviewCardsProps {
  totalLent: number;
  totalBorrowed: number;
  lendingPositionsCount: number;
  borrowingPositionsCount: number;
}

export function LendingOverviewCards({
  totalLent,
  totalBorrowed,
  lendingPositionsCount,
  borrowingPositionsCount
}: LendingOverviewCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
      {/* Total Lent Card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">Total Fornecido</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">${totalLent.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {lendingPositionsCount} posições ativas
          </p>
        </CardContent>
      </Card>
      
      {/* Total Borrowed Card */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-xl">Total Emprestado</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">${totalBorrowed.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground mt-1">
            {borrowingPositionsCount} posições ativas
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

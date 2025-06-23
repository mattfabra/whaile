
import { PositionCard } from "./PositionCard";
import { EmptyPositionsCard } from "./EmptyPositionsCard";

interface BorrowingPosition {
  id: string;
  asset: string;
  amount: number;
  apr: number;
  interest: number;
  collateral: { asset: string; amount: number };
}

interface BorrowingPositionsSectionProps {
  borrowingPositions: BorrowingPosition[];
}

export function BorrowingPositionsSection({ borrowingPositions }: BorrowingPositionsSectionProps) {
  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Seus Financiamentos</h2>
      {borrowingPositions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {borrowingPositions.map((position) => (
            <PositionCard key={position.id} position={position} type="borrowing" />
          ))}
        </div>
      ) : (
        <EmptyPositionsCard type="borrowing" />
      )}
    </div>
  );
}


import { PositionCard } from "./PositionCard";
import { EmptyPositionsCard } from "./EmptyPositionsCard";

interface LendingPosition {
  id: string;
  asset: string;
  amount: number;
  apy: number;
  interest: number;
  startDate: string;
}

interface LendingPositionsSectionProps {
  lendingPositions: LendingPosition[];
}

export function LendingPositionsSection({ lendingPositions }: LendingPositionsSectionProps) {
  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Seus Empréstimos</h2>
      {lendingPositions.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {lendingPositions.map((position) => (
            <PositionCard key={position.id} position={position} type="lending" />
          ))}
        </div>
      ) : (
        <EmptyPositionsCard type="lending" />
      )}
    </div>
  );
}

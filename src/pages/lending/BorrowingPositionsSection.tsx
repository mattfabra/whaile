
import { PositionCard } from "./PositionCard";
import { EmptyPositionsCard } from "./EmptyPositionsCard";
import { BorrowingPosition } from "@/types/wallet";
import { useLanguage } from "@/contexts/LanguageContext";

interface BorrowingPositionsSectionProps {
  borrowingPositions: BorrowingPosition[];
}

export function BorrowingPositionsSection({ borrowingPositions }: BorrowingPositionsSectionProps) {
  const { t } = useLanguage();
  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">{t("lendingPage.yourBorrows")}</h2>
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

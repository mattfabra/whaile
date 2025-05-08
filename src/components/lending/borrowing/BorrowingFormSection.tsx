
import { Input } from "@/components/ui/input";

interface BorrowingFormSectionProps {
  asset: string;
  amount: string;
  onAmountChange: (value: string) => void;
}

export function BorrowingFormSection({ asset, amount, onAmountChange }: BorrowingFormSectionProps) {
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/,/g, ".");
    if (value === "" || /^\d*\.?\d*$/.test(value)) {
      onAmountChange(value);
    }
  };
  
  return (
    <div>
      <label className="text-sm font-medium">Quantidade a tomar emprestada:</label>
      <Input
        type="text"
        value={amount}
        onChange={handleAmountChange}
        placeholder={`0 ${asset}`}
        className="mt-1"
      />
    </div>
  );
}


import { CryptoPrice } from "@/services/crypto/types";

interface CryptoDisplayProps {
  selectedCrypto: string | null;
  getCryptoName: (symbol: string) => string;
  prices: CryptoPrice[];
  placeholderText: string;
}

export const CryptoDisplay: React.FC<CryptoDisplayProps> = ({
  selectedCrypto,
  getCryptoName,
  prices,
  placeholderText
}) => {
  if (!selectedCrypto) {
    return (
      <div className="bg-muted/30 p-2 rounded-md">
        <p className="text-sm text-muted-foreground text-center">{placeholderText}</p>
      </div>
    );
  }

  return (
    <div className="bg-muted/30 p-2 rounded-md">
      <div className="flex justify-between items-center">
        <div>
          <span className="font-medium">{selectedCrypto}</span>
          <span className="text-muted-foreground text-sm ml-2">
            {getCryptoName(selectedCrypto)}
          </span>
        </div>
        <span>${prices.find(c => c.symbol === selectedCrypto)?.price.toLocaleString()}</span>
      </div>
    </div>
  );
};

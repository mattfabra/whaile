
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const QuickTrade = () => {
  return (
    <Card className="p-4">
      <h2 className="mb-4 text-2xl font-semibold">Quick Trade</h2>
      
      <div className="space-y-4">
        <div className="flex gap-2">
          <Select defaultValue="BTC">
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BTC">Bitcoin</SelectItem>
              <SelectItem value="ETH">Ethereum</SelectItem>
              <SelectItem value="SOL">Solana</SelectItem>
            </SelectContent>
          </Select>
          
          <Input type="number" placeholder="Amount" className="flex-1" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button className="bg-success hover:bg-success-hover">Buy</Button>
          <Button className="bg-danger hover:bg-danger-hover">Sell</Button>
        </div>
      </div>
    </Card>
  );
};

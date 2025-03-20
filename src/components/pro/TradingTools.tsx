
import { Card } from "@/components/ui/card";
import { 
  LineChart, Line, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, ReferenceLine
} from "recharts";
import { AreaChart, Area } from "recharts";
import { Scale, ArrowUpDown, DollarSign, TrendingUp, ArrowLeftRight } from "lucide-react";

const openInterestData = [
  { date: 'Mon', btc: 650, eth: 420 },
  { date: 'Tue', btc: 720, eth: 480 },
  { date: 'Wed', btc: 690, eth: 520 },
  { date: 'Thu', btc: 830, eth: 610 },
  { date: 'Fri', btc: 750, eth: 590 },
  { date: 'Sat', btc: 890, eth: 650 },
  { date: 'Sun', btc: 920, eth: 680 },
];

const longShortData = [
  { date: 'Mon', ratio: 1.2 },
  { date: 'Tue', ratio: 1.5 },
  { date: 'Wed', ratio: 1.3 },
  { date: 'Thu', ratio: 0.9 },
  { date: 'Fri', ratio: 0.7 },
  { date: 'Sat', ratio: 0.85 },
  { date: 'Sun', ratio: 1.1 },
];

const fundingRateData = [
  { date: 'Mon', rate: 0.01 },
  { date: 'Tue', rate: 0.015 },
  { date: 'Wed', rate: 0.02 },
  { date: 'Thu', rate: 0.018 },
  { date: 'Fri', rate: 0.012 },
  { date: 'Sat', rate: 0.008 },
  { date: 'Sun', rate: 0.005 },
];

const liquidityData = [
  { price: 50000, amount: 15 },
  { price: 50500, amount: 25 },
  { price: 51000, amount: 40 },
  { price: 51500, amount: 30 },
  { price: 52000, amount: 55 },
  { price: 52500, amount: 20 },
  { price: 53000, amount: 10 },
];

export const TradingTools = () => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <Scale className="w-5 h-5 mr-2 text-primary" />
            Long/Short Ratio
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={longShortData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis domain={[0.5, 2]} />
              <Tooltip 
                formatter={(value) => {
                  // Handle type safely - ensure value is a number before using toFixed
                  return typeof value === 'number' ? value.toFixed(2) : value;
                }} 
              />
              <Line 
                type="monotone" 
                dataKey="ratio" 
                stroke="var(--primary)" 
                strokeWidth={2} 
                dot={{ r: 4 }}
              />
              <ReferenceLine y={1} stroke="#888888" strokeDasharray="3 3" />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-muted/50 p-2 rounded-lg">
                <p className="text-xs text-muted-foreground">Current</p>
                <p className="font-medium">1.1</p>
              </div>
              <div className="bg-muted/50 p-2 rounded-lg">
                <p className="text-xs text-muted-foreground">7d High</p>
                <p className="font-medium">1.5</p>
              </div>
              <div className="bg-muted/50 p-2 rounded-lg">
                <p className="text-xs text-muted-foreground">7d Low</p>
                <p className="font-medium">0.7</p>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              Ratio &gt; 1: More longs than shorts
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <ArrowUpDown className="w-5 h-5 mr-2 text-primary" />
            Open Interest
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={openInterestData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip formatter={(value) => `$${value}M`} />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="btc" 
                stackId="1"
                stroke="#F7931A" 
                fill="#F7931A" 
                fillOpacity={0.5}
                name="BTC" 
              />
              <Area 
                type="monotone" 
                dataKey="eth" 
                stackId="1"
                stroke="#627EEA" 
                fill="#627EEA" 
                fillOpacity={0.5}
                name="ETH" 
              />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <DollarSign className="w-5 h-5 mr-2 text-primary" />
            Funding Rate
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={fundingRateData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis 
                tickFormatter={(value) => {
                  return typeof value === 'number' ? `${(value * 100).toFixed(2)}%` : value;
                }}
              />
              <Tooltip 
                formatter={(value) => {
                  return typeof value === 'number' ? `${(value * 100).toFixed(3)}%` : value;
                }}
              />
              <Bar 
                dataKey="rate" 
                fill="var(--primary)" 
                name="Taxa de Funding" 
              />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="bg-muted/50 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">Atual (BTC)</p>
              <p className="font-medium">0.005% / 8h</p>
            </div>
            <div className="bg-muted/50 p-3 rounded-lg">
              <p className="text-xs text-muted-foreground">Atual (ETH)</p>
              <p className="font-medium">0.008% / 8h</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-primary" />
            Preço Médio de Entrada
          </h3>
          <div className="space-y-3">
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>Bitcoin (BTC)</span>
                <span className="font-medium">$42,850</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Atual: $51,890</span>
                <span className="text-success">+21.1%</span>
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>Ethereum (ETH)</span>
                <span className="font-medium">$2,650</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Atual: $3,120</span>
                <span className="text-success">+17.7%</span>
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>Solana (SOL)</span>
                <span className="font-medium">$105</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Atual: $132.50</span>
                <span className="text-success">+26.2%</span>
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>Portfolio Total</span>
                <span className="font-medium">$28,350</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Atual: $35,740</span>
                <span className="text-success">+26.1%</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-2 flex items-center">
          <ArrowLeftRight className="w-5 h-5 mr-2 text-primary" />
          Análise de Spread e Liquidez
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={liquidityData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" />
            <YAxis 
              dataKey="price" 
              type="category" 
              tickFormatter={(value) => `$${value}`}
            />
            <Tooltip 
              formatter={(value) => {
                return [`$${value}M`, 'Liquidez'];
              }}
              labelFormatter={(value) => `Preço: $${value}`}
            />
            <Bar 
              dataKey="amount" 
              fill="var(--primary)" 
              name="Liquidez" 
            />
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-muted/50 p-2 rounded-lg">
              <p className="text-xs text-muted-foreground">Spread BTC/USD</p>
              <p className="font-medium">0.08%</p>
            </div>
            <div className="bg-muted/50 p-2 rounded-lg">
              <p className="text-xs text-muted-foreground">Slippage (100k USD)</p>
              <p className="font-medium">0.15%</p>
            </div>
            <div className="bg-muted/50 p-2 rounded-lg">
              <p className="text-xs text-muted-foreground">Liquidez Total</p>
              <p className="font-medium">$195M</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

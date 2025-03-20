
import { Card } from "@/components/ui/card";
import { 
  LineChart, Line, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer
} from "recharts";
import { Activity, ArrowUpRight, ArrowDownRight, Whale, Droplet, Database } from "lucide-react";

// Custom Whale icon since it's not in lucide-react
const WhaleIcon = () => {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 mr-2 text-primary">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
    </svg>
  );
};

const whaleMovementData = [
  { time: '1h', buys: 2500, sells: 1800 },
  { time: '2h', buys: 3200, sells: 2100 },
  { time: '3h', buys: 1800, sells: 3500 },
  { time: '4h', buys: 4200, sells: 2300 },
  { time: '5h', buys: 3100, sells: 1900 },
  { time: '6h', buys: 5200, sells: 2800 },
];

const networkActivityData = [
  { network: 'Ethereum', transactions: 1250, users: 850, fees: 12.5 },
  { network: 'Solana', transactions: 4800, users: 1200, fees: 0.05 },
  { network: 'Arbitrum', transactions: 2100, users: 650, fees: 0.25 },
  { network: 'Optimism', transactions: 1800, users: 520, fees: 0.15 },
  { network: 'Polygon', transactions: 3500, users: 980, fees: 0.02 },
];

const stakingData = [
  { asset: 'ETH', amount: 32500000, value: 97500000000, yield: 3.8 },
  { asset: 'SOL', amount: 372000000, value: 36456000000, yield: 6.2 },
  { asset: 'DOT', amount: 620000000, value: 3720000000, yield: 14.5 },
  { asset: 'ADA', amount: 25800000000, value: 7740000000, yield: 3.2 },
  { asset: 'ATOM', amount: 210000000, value: 1890000000, yield: 18.6 },
];

const capitalFlowData = [
  { date: '1/1', inflow: 250, outflow: 180 },
  { date: '2/1', inflow: 320, outflow: 210 },
  { date: '3/1', inflow: 180, outflow: 350 },
  { date: '4/1', inflow: 420, outflow: 230 },
  { date: '5/1', inflow: 310, outflow: 190 },
  { date: '6/1', inflow: 520, outflow: 280 },
];

export const OnChainData = () => {
  return (
    <div className="space-y-6">
      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-2 flex items-center">
          <WhaleIcon />
          Movimentação de Baleias
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={whaleMovementData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip formatter={(value) => `$${value}k`} />
            <Legend />
            <Bar dataKey="buys" fill="#22C55E" name="Compras" />
            <Bar dataKey="sells" fill="#EF4444" name="Vendas" />
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-4 space-y-2">
          <div className="bg-muted/50 p-3 rounded-lg">
            <div className="flex justify-between">
              <span className="text-sm">Maior Transação (24h)</span>
              <span className="font-medium text-success">+$25.8M (BTC)</span>
            </div>
          </div>
          <div className="bg-muted/50 p-3 rounded-lg">
            <div className="flex justify-between">
              <span className="text-sm">Saída de Exchange (24h)</span>
              <span className="font-medium">$1.2B</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <Droplet className="w-5 h-5 mr-2 text-primary" />
            Fluxo de Capital
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={capitalFlowData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip formatter={(value) => `$${value}M`} />
              <Legend />
              <Bar dataKey="inflow" fill="#22C55E" name="Entrada" />
              <Bar dataKey="outflow" fill="#EF4444" name="Saída" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <Activity className="w-5 h-5 mr-2 text-primary" />
            Atividade Blockchain
          </h3>
          <div className="space-y-3">
            {networkActivityData.map((network, index) => (
              <div key={index} className="bg-muted/50 p-3 rounded-lg">
                <div className="flex justify-between mb-1">
                  <span className="text-sm">{network.network}</span>
                  <span className="text-sm">{network.transactions} tx/min</span>
                </div>
                <div className="h-2 bg-primary/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary" 
                    style={{ width: `${(network.transactions / 5000) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <Database className="w-5 h-5 mr-2 text-primary" />
            Volume de Staking
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-1">Ativo</th>
                  <th className="text-right py-2 px-1">Valor</th>
                  <th className="text-right py-2 px-1">Yield</th>
                </tr>
              </thead>
              <tbody>
                {stakingData.map((item, index) => (
                  <tr key={index} className="border-b last:border-0">
                    <td className="py-2 px-1">{item.asset}</td>
                    <td className="text-right py-2 px-1">${(item.value / 1000000000).toFixed(1)}B</td>
                    <td className="text-right py-2 px-1 text-success">{item.yield}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2">Endereços Ativos</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={[
              { date: '1/1', eth: 650, sol: 420, arb: 180 },
              { date: '2/1', eth: 720, sol: 480, arb: 210 },
              { date: '3/1', eth: 590, sol: 520, arb: 250 },
              { date: '4/1', eth: 830, sol: 610, arb: 320 },
              { date: '5/1', eth: 750, sol: 590, arb: 280 },
              { date: '6/1', eth: 890, sol: 650, arb: 350 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip formatter={(value) => `${value}k`} />
              <Legend />
              <Line type="monotone" dataKey="eth" stroke="#8884d8" name="Ethereum" />
              <Line type="monotone" dataKey="sol" stroke="#82ca9d" name="Solana" />
              <Line type="monotone" dataKey="arb" stroke="#ffc658" name="Arbitrum" />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
};

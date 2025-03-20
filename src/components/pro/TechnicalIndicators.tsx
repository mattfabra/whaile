
import { Card } from "@/components/ui/card";
import { 
  LineChart, Line, AreaChart, Area, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Scatter, ScatterChart, ZAxis
} from "recharts";
import { TrendingUp, ChevronUp, ChevronDown, Activity, BarChart3 } from "lucide-react";

const portfolioEvolutionData = [
  { date: '1/1', value: 10000 },
  { date: '2/1', value: 11200 },
  { date: '3/1', value: 10800 },
  { date: '4/1', value: 12500 },
  { date: '5/1', value: 13800 },
  { date: '6/1', value: 13200 },
  { date: '7/1', value: 15400 },
];

const correlationData = [
  { x: 12, y: 8, z: 'BTC', name: 'Bitcoin' },
  { x: 7, y: 10, z: 'ETH', name: 'Ethereum' },
  { x: 9, y: 5, z: 'SOL', name: 'Solana' },
  { x: 3, y: 7, z: 'AVAX', name: 'Avalanche' },
  { x: 6, y: 3, z: 'ADA', name: 'Cardano' },
];

const technicalData = [
  { date: '1/1', price: 100, rsi: 45, macd: -2, signal: -1 },
  { date: '2/1', price: 120, rsi: 65, macd: 0, signal: -0.5 },
  { date: '3/1', price: 110, rsi: 55, macd: 1, signal: 0 },
  { date: '4/1', price: 140, rsi: 75, macd: 2, signal: 1 },
  { date: '5/1', price: 160, rsi: 85, macd: 3, signal: 2 },
  { date: '6/1', price: 150, rsi: 60, macd: 2, signal: 2.5 },
  { date: '7/1', price: 180, rsi: 70, macd: 1, signal: 2 },
];

const dominanceData = [
  { name: 'BTC', value: 42 },
  { name: 'ETH', value: 18 },
  { name: 'Altcoins', value: 40 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28'];

export const TechnicalIndicators = () => {
  return (
    <div className="space-y-6">
      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-2 flex items-center">
          <TrendingUp className="w-5 h-5 mr-2 text-primary" />
          Evolução do Portfólio
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={portfolioEvolutionData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip formatter={(value) => `$${value}`} />
            <Area type="monotone" dataKey="value" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.2} />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2">Correlação entre Ativos</h3>
          <ResponsiveContainer width="100%" height={200}>
            <ScatterChart>
              <CartesianGrid />
              <XAxis type="number" dataKey="x" name="Retorno" />
              <YAxis type="number" dataKey="y" name="Volatilidade" />
              <ZAxis type="category" dataKey="z" name="Coin" />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-background border border-border p-2 rounded">
                      <p className="font-medium">{payload[0].payload.name}</p>
                      <p>Retorno: {payload[0].value}%</p>
                      <p>Volatilidade: {payload[1].value}%</p>
                    </div>
                  );
                }
                return null;
              }} />
              <Scatter 
                name="Ativos" 
                data={correlationData} 
                fill="var(--primary)" 
                shape={(props) => {
                  return (
                    <circle 
                      cx={props.cx} 
                      cy={props.cy} 
                      r={10} 
                      fill={props.fill} 
                      fillOpacity={0.6}
                    />
                  );
                }}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2">RSI e MACD</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={technicalData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="rsi" stroke="#8884d8" name="RSI" />
              <Line yAxisId="right" type="monotone" dataKey="macd" stroke="#82ca9d" name="MACD" />
              <Line yAxisId="right" type="monotone" dataKey="signal" stroke="#ffc658" name="Signal" />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2">Dominância de Mercado</h3>
          <div className="space-y-3">
            {dominanceData.map((item, index) => (
              <div key={index} className="bg-muted/50 p-3 rounded-lg">
                <div className="flex justify-between mb-1">
                  <span className="flex items-center">
                    <div className="w-3 h-3 mr-2" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                    <span>{item.name}</span>
                  </span>
                  <span className="font-medium">{item.value}%</span>
                </div>
                <div className="h-2 bg-primary/20 rounded-full overflow-hidden">
                  <div 
                    className="h-full" 
                    style={{ 
                      width: `${item.value}%`, 
                      backgroundColor: COLORS[index % COLORS.length] 
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2">Heatmap de Performance</h3>
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-success/20 p-2 rounded-lg">
                <div className="flex items-center justify-between">
                  <span>SOL</span>
                  <span className="flex items-center text-success">
                    <ChevronUp className="w-4 h-4" />
                    +18.5%
                  </span>
                </div>
              </div>
              <div className="bg-success/10 p-2 rounded-lg">
                <div className="flex items-center justify-between">
                  <span>ETH</span>
                  <span className="flex items-center text-success">
                    <ChevronUp className="w-4 h-4" />
                    +12.2%
                  </span>
                </div>
              </div>
              <div className="bg-success/5 p-2 rounded-lg">
                <div className="flex items-center justify-between">
                  <span>BTC</span>
                  <span className="flex items-center text-success">
                    <ChevronUp className="w-4 h-4" />
                    +8.7%
                  </span>
                </div>
              </div>
              <div className="bg-destructive/5 p-2 rounded-lg">
                <div className="flex items-center justify-between">
                  <span>AVAX</span>
                  <span className="flex items-center text-destructive">
                    <ChevronDown className="w-4 h-4" />
                    -2.1%
                  </span>
                </div>
              </div>
              <div className="bg-destructive/10 p-2 rounded-lg">
                <div className="flex items-center justify-between">
                  <span>DOT</span>
                  <span className="flex items-center text-destructive">
                    <ChevronDown className="w-4 h-4" />
                    -5.4%
                  </span>
                </div>
              </div>
              <div className="bg-destructive/20 p-2 rounded-lg">
                <div className="flex items-center justify-between">
                  <span>DOGE</span>
                  <span className="flex items-center text-destructive">
                    <ChevronDown className="w-4 h-4" />
                    -9.8%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

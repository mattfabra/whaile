
import { Card } from "@/components/ui/card";
import { 
  LineChart, Line, BarChart, Bar, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Cell
} from "recharts";
import { ArrowUpRight, ArrowDownRight, Activity, BarChart3, PieChart as PieChartIcon } from "lucide-react";

const profitLossData = [
  { name: "Jan", profit: 2500, loss: -1200 },
  { name: "Feb", profit: 3200, loss: -800 },
  { name: "Mar", profit: 1800, loss: -2100 },
  { name: "Apr", profit: 4200, loss: -500 },
  { name: "May", profit: 3100, loss: -1300 },
  { name: "Jun", profit: 5200, loss: -700 },
];

const performanceData = [
  { name: "Portfolio", value: 12.5 },
  { name: "BTC", value: 9.2 },
  { name: "ETH", value: 15.8 },
  { name: "S&P 500", value: 7.4 },
];

const sectorExposureData = [
  { name: "DeFi", value: 35 },
  { name: "NFTs", value: 10 },
  { name: "Layer 1", value: 25 },
  { name: "Layer 2", value: 15 },
  { name: "Infrastructure", value: 15 },
];

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export const PortfolioAnalytics = () => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <Activity className="w-5 h-5 mr-2 text-primary" />
            P/L Detalhado
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={profitLossData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="profit" fill="#22C55E" name="Lucro" />
              <Bar dataKey="loss" fill="#EF4444" name="Prejuízo" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-primary" />
            Análise de Rentabilidade
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="var(--primary)" name="% Retorno">
                {performanceData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-2 flex items-center">
          <PieChartIcon className="w-5 h-5 mr-2 text-primary" />
          Exposição por Setor
        </h3>
        <div className="flex flex-col md:flex-row items-center">
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={sectorExposureData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={80}
                fill="var(--primary)"
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
              >
                {sectorExposureData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `${value}%`} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 md:mt-0 space-y-2">
            {sectorExposureData.map((item, index) => (
              <div key={index} className="flex items-center">
                <div className="w-3 h-3 mr-2" style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                <span className="text-sm">{item.name}: {item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2">Risco vs. Retorno</h3>
          <div className="space-y-3">
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="text-sm">Sharpe Ratio</span>
                <span className="font-medium">1.82</span>
              </div>
              <div className="h-2 bg-primary/20 rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{width: '75%'}}></div>
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="text-sm">Sortino Ratio</span>
                <span className="font-medium">2.14</span>
              </div>
              <div className="h-2 bg-primary/20 rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{width: '85%'}}></div>
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="text-sm">Volatilidade (30d)</span>
                <span className="font-medium">12.8%</span>
              </div>
              <div className="h-2 bg-primary/20 rounded-full overflow-hidden">
                <div className="h-full bg-primary" style={{width: '65%'}}></div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2">Histórico de Alocações</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={[
              { month: 'Jan', crypto: 65, stocks: 20, stables: 15 },
              { month: 'Feb', crypto: 70, stocks: 15, stables: 15 },
              { month: 'Mar', crypto: 55, stocks: 25, stables: 20 },
              { month: 'Apr', crypto: 60, stocks: 30, stables: 10 },
              { month: 'May', crypto: 75, stocks: 15, stables: 10 },
              { month: 'Jun', crypto: 65, stocks: 20, stables: 15 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="crypto" stroke="#8884d8" name="Crypto" />
              <Line type="monotone" dataKey="stocks" stroke="#82ca9d" name="Stocks" />
              <Line type="monotone" dataKey="stables" stroke="#ffc658" name="Stables" />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
};


import { Card } from "@/components/ui/card";
import { 
  LineChart, Line, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer
} from "recharts";
import { AlertTriangle, TrendingUp, TrendingDown, Bell, Activity, MessageCircle, Fuel } from "lucide-react";
import { Switch } from "@/components/ui/switch";

const sentimentData = [
  { date: 'Mon', positive: 65, negative: 35, neutral: 40 },
  { date: 'Tue', positive: 55, negative: 45, neutral: 50 },
  { date: 'Wed', positive: 70, negative: 30, neutral: 35 },
  { date: 'Thu', positive: 60, negative: 40, neutral: 45 },
  { date: 'Fri', positive: 75, negative: 25, neutral: 30 },
  { date: 'Sat', positive: 80, negative: 20, neutral: 25 },
  { date: 'Sun', positive: 85, negative: 15, neutral: 20 },
];

const gasData = [
  { time: '09:00', price: 15 },
  { time: '10:00', price: 22 },
  { time: '11:00', price: 18 },
  { time: '12:00', price: 25 },
  { time: '13:00', price: 30 },
  { time: '14:00', price: 28 },
  { time: '15:00', price: 20 },
];

const upcomingEvents = [
  { date: '25 Jul', event: 'Ethereum Shanghai Upgrade', impact: 'high' },
  { date: '02 Aug', event: 'BTC Spot ETF Decision', impact: 'high' },
  { date: '15 Aug', event: 'Solana Token Unlock', impact: 'medium' },
  { date: '20 Aug', event: 'Polygon zkEVM Launch', impact: 'medium' },
  { date: '01 Sep', event: 'Arbitrum Tokenomics Update', impact: 'low' },
];

export const SmartAlerts = () => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold flex items-center">
              <Bell className="w-5 h-5 mr-2 text-primary" />
              Breakout Alerts
            </h3>
            <Switch checked={true} />
          </div>
          <div className="space-y-3">
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2 text-success" />
                  BTC Resistência
                </span>
                <span className="text-sm font-medium">$52,500</span>
              </div>
              <div className="text-sm text-muted-foreground">
                Atual: $51,890 (1.2% abaixo)
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="flex items-center">
                  <TrendingDown className="w-4 h-4 mr-2 text-destructive" />
                  ETH Suporte
                </span>
                <span className="text-sm font-medium">$2,850</span>
              </div>
              <div className="text-sm text-muted-foreground">
                Atual: $3,120 (9.5% acima)
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2 text-success" />
                  SOL Resistência
                </span>
                <span className="text-sm font-medium">$135</span>
              </div>
              <div className="text-sm text-muted-foreground">
                Atual: $132.50 (1.8% abaixo)
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold flex items-center">
              <MessageCircle className="w-5 h-5 mr-2 text-primary" />
              Análise de Sentimento
            </h3>
            <Switch checked={true} />
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={sentimentData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="positive" fill="#22C55E" name="Positivo" />
              <Bar dataKey="negative" fill="#EF4444" name="Negativo" />
              <Bar dataKey="neutral" fill="#94A3B8" name="Neutral" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold flex items-center">
              <Fuel className="w-5 h-5 mr-2 text-primary" />
              Taxas de Gas em Tempo Real
            </h3>
            <Switch checked={true} />
          </div>
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={gasData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip formatter={(value) => `${value} Gwei`} />
              <Line type="monotone" dataKey="price" stroke="var(--primary)" />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4 flex justify-between text-sm">
            <div>
              <p className="text-muted-foreground">Atual</p>
              <p className="font-medium">20 Gwei</p>
            </div>
            <div>
              <p className="text-muted-foreground">Médio (24h)</p>
              <p className="font-medium">23 Gwei</p>
            </div>
            <div>
              <p className="text-muted-foreground">Alerta</p>
              <p className="font-medium text-success">Baixo</p>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2 text-primary" />
              Stop-Loss & Take-Profit
            </h3>
            <Switch checked={true} />
          </div>
          <div className="space-y-3">
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>BTC Take-Profit</span>
                <span className="text-sm font-medium text-success">$58,500</span>
              </div>
              <div className="h-1 bg-primary/20 rounded-full overflow-hidden">
                <div className="h-full bg-success" style={{width: '85%'}}></div>
              </div>
              <div className="flex justify-between text-xs mt-1">
                <span>Atual: $51,890</span>
                <span>+12.7% restante</span>
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>ETH Stop-Loss</span>
                <span className="text-sm font-medium text-destructive">$2,750</span>
              </div>
              <div className="h-1 bg-primary/20 rounded-full overflow-hidden">
                <div className="h-full bg-destructive" style={{width: '25%'}}></div>
              </div>
              <div className="flex justify-between text-xs mt-1">
                <span>Atual: $3,120</span>
                <span>-11.8% até acionamento</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold flex items-center">
            <Activity className="w-5 h-5 mr-2 text-primary" />
            Eventos Importantes
          </h3>
          <Switch checked={true} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-2 px-2">Data</th>
                <th className="text-left py-2 px-2">Evento</th>
                <th className="text-right py-2 px-2">Impacto</th>
              </tr>
            </thead>
            <tbody>
              {upcomingEvents.map((event, index) => (
                <tr key={index} className="border-b last:border-0">
                  <td className="py-2 px-2">{event.date}</td>
                  <td className="py-2 px-2">{event.event}</td>
                  <td className="text-right py-2 px-2">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      event.impact === 'high' ? 'bg-destructive/20 text-destructive' :
                      event.impact === 'medium' ? 'bg-warning/20 text-warning/80' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {event.impact}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};


import { Card } from "@/components/ui/card";
import { FileTextIcon, TrendingUp, GitCompare, Database, FileBarChart, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

const backTestData = [
  { month: 'Jan', strategy1: 8.5, strategy2: 5.2, market: 4.1 },
  { month: 'Feb', strategy1: -2.1, strategy2: -1.5, market: -3.8 },
  { month: 'Mar', strategy1: 5.8, strategy2: 3.9, market: 2.7 },
  { month: 'Apr', strategy1: 9.2, strategy2: 7.5, market: 6.3 },
  { month: 'May', strategy1: -3.5, strategy2: -2.1, market: -5.2 },
  { month: 'Jun', strategy1: 12.5, strategy2: 8.7, market: 7.6 },
];

const priceComparisonData = [
  { exchange: 'Binance', btcPrice: 51890, ethPrice: 3120, spread: 0.05 },
  { exchange: 'Coinbase', btcPrice: 51905, ethPrice: 3125, spread: 0.08 },
  { exchange: 'Kraken', btcPrice: 51870, ethPrice: 3118, spread: 0.10 },
  { exchange: 'Uniswap', btcPrice: 51950, ethPrice: 3135, spread: 0.25 },
  { exchange: 'dYdX', btcPrice: 51880, ethPrice: 3122, spread: 0.12 },
];

export const InstitutionalTools = () => {
  return (
    <div className="space-y-6">
      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-4 flex items-center">
          <FileTextIcon className="w-5 h-5 mr-2 text-primary" />
          Relatórios Personalizados
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Button variant="outline" className="flex flex-col h-auto py-4 px-2 gap-2">
            <FileText className="w-5 h-5" />
            <span className="text-sm">Relatório Diário</span>
          </Button>
          <Button variant="outline" className="flex flex-col h-auto py-4 px-2 gap-2">
            <FileBarChart className="w-5 h-5" />
            <span className="text-sm">Análise Semanal</span>
          </Button>
          <Button variant="outline" className="flex flex-col h-auto py-4 px-2 gap-2">
            <FileText className="w-5 h-5" />
            <span className="text-sm">Tax Report</span>
          </Button>
          <Button variant="outline" className="flex flex-col h-auto py-4 px-2 gap-2">
            <FileBarChart className="w-5 h-5" />
            <span className="text-sm">Performance</span>
          </Button>
        </div>
        <div className="flex justify-end mt-3">
          <Button size="sm">
            Exportar PDF
          </Button>
        </div>
      </Card>

      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-2 flex items-center">
          <TrendingUp className="w-5 h-5 mr-2 text-primary" />
          Backtesting de Estratégias
        </h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={backTestData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={(value) => `${value}%`} />
            <Tooltip formatter={(value) => `${value}%`} />
            <Legend />
            <Bar dataKey="strategy1" name="DCA + Rebalance" fill="#8884d8" />
            <Bar dataKey="strategy2" name="MACD Crossover" fill="#82ca9d" />
            <Bar dataKey="market" name="Mercado (BTC)" fill="#ffc658" />
          </BarChart>
        </ResponsiveContainer>
        <div className="mt-4 space-y-2">
          <div className="bg-muted/50 p-3 rounded-lg">
            <div className="flex justify-between mb-1">
              <span>Retorno Acumulado (6 meses)</span>
              <span className="font-medium">Strategy 1: +30.4%</span>
            </div>
            <div className="flex justify-between mb-1">
              <span></span>
              <span className="font-medium">Strategy 2: +22.7%</span>
            </div>
            <div className="flex justify-between">
              <span></span>
              <span className="font-medium">Mercado: +11.7%</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <GitCompare className="w-5 h-5 mr-2 text-primary" />
            Cotações Multiplataforma
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-1">Exchange</th>
                  <th className="text-right py-2 px-1">BTC/USD</th>
                  <th className="text-right py-2 px-1">ETH/USD</th>
                  <th className="text-right py-2 px-1">Spread</th>
                </tr>
              </thead>
              <tbody>
                {priceComparisonData.map((item, index) => (
                  <tr key={index} className="border-b last:border-0">
                    <td className="py-2 px-1">{item.exchange}</td>
                    <td className="text-right py-2 px-1">${item.btcPrice}</td>
                    <td className="text-right py-2 px-1">${item.ethPrice}</td>
                    <td className="text-right py-2 px-1">{item.spread}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            Atualizado há 32 segundos
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-2 flex items-center">
            <Database className="w-5 h-5 mr-2 text-primary" />
            Histórico Detalhado de Transações
          </h3>
          <div className="space-y-3">
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="flex items-center text-success">
                  <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                  Compra
                </span>
                <span className="font-medium">0.25 BTC</span>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>20 Jul 2023, 15:32</span>
                <span>$45,850</span>
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="flex items-center text-destructive">
                  <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
                    <polyline points="18 15 12 9 6 15"></polyline>
                  </svg>
                  Venda
                </span>
                <span className="font-medium">2.5 ETH</span>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>18 Jul 2023, 09:45</span>
                <span>$2,920</span>
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span className="flex items-center text-info">
                  <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="mr-1">
                    <circle cx="12" cy="12" r="2"/>
                    <path d="M16.24 7.76a6 6 0 0 1 0 8.49m-8.48-.01a6 6 0 0 1 0-8.49m11.31-2.82a10 10 0 0 1 0 14.14m-14.14 0a10 10 0 0 1 0-14.14"/>
                  </svg>
                  Stake
                </span>
                <span className="font-medium">10 SOL</span>
              </div>
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>15 Jul 2023, 14:20</span>
                <span>7.5% APY</span>
              </div>
            </div>
          </div>
          <div className="mt-3">
            <Button variant="outline" size="sm" className="w-full">
              Ver Todas as Transações
            </Button>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <h3 className="text-lg font-semibold mb-2 flex items-center">
          <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="mr-2 text-primary">
            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
          Gestão de Riscos
        </h3>
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>VaR (1 dia, 95%)</span>
                <span className="font-medium">-8.2%</span>
              </div>
              <div className="text-sm text-muted-foreground">
                Perda máxima esperada
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>CVaR (1 dia, 95%)</span>
                <span className="font-medium">-12.5%</span>
              </div>
              <div className="text-sm text-muted-foreground">
                Perda média esperada
              </div>
            </div>
            
            <div className="bg-muted/50 p-3 rounded-lg">
              <div className="flex justify-between mb-1">
                <span>Índice Sharpe</span>
                <span className="font-medium">1.82</span>
              </div>
              <div className="text-sm text-muted-foreground">
                Retorno ajustado ao risco
              </div>
            </div>
          </div>
          
          <div className="bg-muted/50 p-4 rounded-lg">
            <h4 className="font-medium mb-2">Simulação de Cenários</h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span>BTC -30%</span>
                <div className="h-2 w-32 bg-primary/20 rounded-full overflow-hidden">
                  <div className="h-full bg-destructive" style={{width: '80%'}}></div>
                </div>
                <span className="text-destructive">-18.5%</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span>ETH -40%</span>
                <div className="h-2 w-32 bg-primary/20 rounded-full overflow-hidden">
                  <div className="h-full bg-destructive" style={{width: '50%'}}></div>
                </div>
                <span className="text-destructive">-12.2%</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span>ALT -60%</span>
                <div className="h-2 w-32 bg-primary/20 rounded-full overflow-hidden">
                  <div className="h-full bg-destructive" style={{width: '40%'}}></div>
                </div>
                <span className="text-destructive">-9.5%</span>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

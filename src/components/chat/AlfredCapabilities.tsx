
import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Wallet, 
  Shield, 
  Users, 
  BarChart3, 
  Bell, 
  Settings,
  Zap,
  TrendingUp
} from "lucide-react";

export const AlfredCapabilities: React.FC = () => {
  const capabilities = [
    {
      icon: <Wallet className="h-4 w-4" />,
      title: "Operações Financeiras",
      description: "Comprar, vender, trocar, staking e empréstimos",
      examples: ["Compre R$ 1000 de Bitcoin", "Faça staking de 2 ETH", "Empreste 500 USDT"]
    },
    {
      icon: <Shield className="h-4 w-4" />,
      title: "Seguros P2P",
      description: "Ative proteção para viagens, voos e cripto",
      examples: ["Ative seguro de viagem", "Proteja contra hack", "Seguro de voo"]
    },
    {
      icon: <BarChart3 className="h-4 w-4" />,
      title: "Relatórios",
      description: "Análises detalhadas do seu portfólio",
      examples: ["Resumo semanal", "Performance mensal", "Análise de riscos"]
    },
    {
      icon: <Bell className="h-4 w-4" />,
      title: "Alertas Inteligentes",
      description: "Notificações e ordens condicionais",
      examples: ["Avise se BTC cair para R$ 500k", "Compre automaticamente", "Stop-loss"]
    },
    {
      icon: <Users className="h-4 w-4" />,
      title: "Comunidade",
      description: "Interaja e compartilhe na rede social",
      examples: ["Poste minha conquista", "Compartilhe análise", "Curtir posts"]
    },
    {
      icon: <Settings className="h-4 w-4" />,
      title: "Configurações",
      description: "Personalize sua experiência",
      examples: ["Defina limites", "Configure alertas", "Preferências"]
    }
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Zap className="h-5 w-5 text-primary" />
        <h3 className="text-lg font-semibold">Capacidades do Alfred AI</h3>
        <Badge variant="secondary">Concierge Inteligente</Badge>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {capabilities.map((capability, index) => (
          <Card key={index} className="p-4 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-primary/10 rounded-lg text-primary">
                {capability.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm mb-1">{capability.title}</h4>
                <p className="text-xs text-muted-foreground mb-2">{capability.description}</p>
                <div className="space-y-1">
                  {capability.examples.map((example, exIndex) => (
                    <div key={exIndex} className="text-xs text-muted-foreground bg-muted/30 px-2 py-1 rounded">
                      "{example}"
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
      
      <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center gap-2 mb-2">
          <TrendingUp className="h-4 w-4 text-blue-600" />
          <span className="text-sm font-medium text-blue-800">Limitações Importantes</span>
        </div>
        <ul className="text-xs text-blue-700 space-y-1">
          <li>• Não forneço conselhos financeiros ou de investimento</li>
          <li>• Sempre peço confirmação antes de executar operações</li>
          <li>• Não analiso mercado nem faço previsões de preço</li>
          <li>• Todas as ações financeiras requerem sua autorização explícita</li>
        </ul>
      </div>
    </div>
  );
};

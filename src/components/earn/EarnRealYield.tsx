import { RendaFixaAmericanaCard } from "./RendaFixaAmericanaCard";
import { DolarRendendoCard } from "./DolarRendendoCard";
import { InvestimentoProtegidoCard } from "./InvestimentoProtegidoCard";

export const EarnRealYield = () => {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-1">Renda Real</h2>
        <p className="text-muted-foreground">Invista em ativos reais e receba rendimento estável.</p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🇺🇸</span>
          <h3 className="text-lg font-semibold">Renda Fixa Americana</h3>
        </div>
        <RendaFixaAmericanaCard />
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">💵</span>
          <h3 className="text-lg font-semibold">Dólar Rendendo</h3>
        </div>
        <DolarRendendoCard />
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🛡️</span>
          <h3 className="text-lg font-semibold">Investimento Protegido</h3>
        </div>
        <InvestimentoProtegidoCard />
      </div>

      <p className="text-xs text-muted-foreground text-center pt-4 border-t">
        🇧🇷 Tesouro Selic tokenizado — Em breve
      </p>
    </div>
  );
};

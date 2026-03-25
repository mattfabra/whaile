import { ConservadorSection } from "./ConservadorSection";
import { ModeradoSection } from "./ModeradoSection";
import { ProtectedInvestmentSection } from "./ProtectedInvestmentSection";
import { ArrojadoSection } from "./ArrojadoSection";

export const EarnRealYield = () => {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold mb-1">Renda Real</h2>
        <p className="text-muted-foreground">Invista em ativos reais e receba rendimento estável.</p>
      </div>

      {/* Conservador */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🟢</span>
          <h3 className="text-lg font-semibold">Conservador</h3>
        </div>
        <ConservadorSection />
      </div>

      {/* Moderado */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🟡</span>
          <h3 className="text-lg font-semibold">Moderado</h3>
        </div>
        <ModeradoSection />
      </div>

      {/* Investimento Protegido */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🛡️</span>
          <h3 className="text-lg font-semibold">Investimento Protegido</h3>
        </div>
        <ProtectedInvestmentSection />
      </div>

      {/* Arrojado */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">🔴</span>
          <h3 className="text-lg font-semibold">Arrojado</h3>
        </div>
        <ArrojadoSection />
      </div>

      {/* Footer */}
      <p className="text-xs text-muted-foreground text-center pt-4 border-t">
        🇧🇷 Tesouro Selic tokenizado — Em breve
      </p>
    </div>
  );
};

import { StandardLiquidity } from "./StandardLiquidity";

export const EarnLiquidity = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-1">Liquidez</h2>
        <p className="text-muted-foreground">Invista em ativos reais e receba rendimento estável.</p>

      </div>
      <StandardLiquidity />
    </div>
  );
};

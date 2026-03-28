import { StandardLiquidity } from "./StandardLiquidity";

export const EarnLiquidity = () => {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-1">Liquidez</h2>
        <p className="text-muted-foreground">Forneça liquidez em pares de moedas e ganhe uma parte das trocas.</p>
      </div>
      <StandardLiquidity />
    </div>
  );
};

import type { ConfirmationData } from "@/hooks/useAlfredChat";

const OPERATION_LABELS: Record<string, string> = {
  swap: "Troca de moedas", comprar: "Compra", vender: "Venda",
  staking: "Staking", staking_resgate: "Resgate de Staking",
  liquidez: "Liquidez", liquidez_resgate: "Resgate de Liquidez",
  renda_real: "Renda Real", renda_real_resgate: "Resgate de Renda Real",
  emprestar: "Emprestar", emprestar_resgate: "Resgate",
  pegar_emprestado: "Pegar Emprestado", pagar_emprestimo: "Pagamento de Empréstimo",
  adicionar_garantia: "Garantia",
};

const first = (details: Record<string, any>, keys: string[]) => {
  for (const key of keys) {
    const candidate = details[key];
    if (candidate !== undefined && candidate !== null && String(candidate).trim()) return String(candidate);
  }
  return "Não informado";
};

export function generateAlfredOperationReceipt(data: ConfirmationData): string {
  const operation = data.operation || "";
  const details = data.details || {};
  const label = OPERATION_LABELS[operation] || operation || "Operação";
  const title = operation === "swap" ? "Swap realizado" : `${label} realizado`;
  const lines = [`${title} com sucesso!`, "", "Extrato:", `- Operação: ${label}`];

  if (["swap", "comprar", "vender"].includes(operation)) {
    lines.push(`- Enviado: ${first(details, ["de", "from", "enviado", "fromAmount"])}`);
    lines.push(`- Recebido: ~${first(details, ["para", "to", "recebido", "toAmount"])}`);
  } else if (operation === "staking") {
    lines.push(`- Depositado: ${first(details, ["quantidade", "amount"])}`);
    lines.push(`- Rendimento estimado ao ano: ${first(details, ["apy", "rendimento"])}`);
  } else if (operation === "liquidez") {
    lines.push(`- Depositado: ${first(details, ["totalBRL", "amountBRL", "quantidade", "amount"])}`);
    lines.push(`- Par: ${first(details, ["par", "pool"])}`);
    lines.push(`- Rendimento estimado: ${first(details, ["apy", "rendimento"])}`);
  } else if (operation === "renda_real") {
    lines.push(`- Investido: ${first(details, ["quantidade", "amount", "totalBRL"])}`);
    lines.push(`- Produto: ${first(details, ["produto", "product", "asset"])}`);
    lines.push(`- Rendimento estimado: ${first(details, ["apy", "rendimento"])}`);
  } else if (operation === "emprestar") {
    lines.push(`- Depositado: ${first(details, ["quantidade", "amount"])}`);
    lines.push(`- Juros estimados ao ano: ${first(details, ["apy", "juros"])}`);
  } else if (operation === "pegar_emprestado") {
    lines.push(`- Garantia: ${first(details, ["garantia", "collateral", "collateralAmount"])}`);
    lines.push(`- Valor recebido: ${first(details, ["valor", "amount", "borrowAmount"])}`);
    lines.push(`- Taxa de juros: ${first(details, ["taxa", "juros", "interest"])}`);
  } else {
    lines.push(`- Detalhes: ${first(details, ["summary", "produto", "product", "token", "amount"])}`);
  }

  const fee = first(details, ["whaileFeeBRL", "whaileFee"]);
  const now = new Date();
  lines.push(`- Taxa Whaile: ${fee === "Não informado" ? "R$ 0,00" : fee}`);
  lines.push(`- Horário: ${now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} - ${now.toLocaleDateString("pt-BR")}`);
  lines.push("", "Seu saldo foi atualizado.");
  return lines.join("\n");
}
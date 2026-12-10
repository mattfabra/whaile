const OPERATION_LABELS: Record<string, string> = {
  swap: "Troca de moedas",
  comprar: "Compra",
  vender: "Venda",
  staking: "Staking",
  staking_resgate: "Resgate de Staking",
  liquidez: "Liquidez",
  liquidez_resgate: "Resgate de Liquidez",
  renda_real: "Renda Real",
  renda_real_resgate: "Resgate de Renda Real",
  emprestar: "Emprestar",
  emprestar_resgate: "Resgate",
  pegar_emprestado: "Pegar Emprestado",
  pagar_emprestimo: "Pagamento de Empréstimo",
  adicionar_garantia: "Garantia",
};

function value(details: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const candidate = details[key];
    if (candidate !== undefined && candidate !== null && String(candidate).trim()) {
      return String(candidate);
    }
  }
  return "Não informado";
}

export function buildOperationReceipt(
  operation: string,
  details: Record<string, unknown>,
  txSignature?: string,
  completedAt = new Date(),
): string {
  const label = OPERATION_LABELS[operation] || operation || "Operação";
  const title = operation === "swap" ? "Swap realizado" : `${label} realizado`;
  const lines = [`${title} com sucesso!`, "", "Extrato:", `- Operação: ${label}`];

  if (["swap", "comprar", "vender"].includes(operation)) {
    lines.push(`- Enviado: ${value(details, ["de", "from", "enviado", "fromAmount"])}`);
    lines.push(`- Recebido: ~${value(details, ["para", "to", "recebido", "toAmount"])}`);
  } else if (operation === "staking") {
    lines.push(`- Depositado: ${value(details, ["quantidade", "amount"])}`);
    lines.push(`- Rendimento estimado ao ano: ${value(details, ["apy", "rendimento"])}`);
  } else if (operation === "liquidez") {
    lines.push(`- Depositado: ${value(details, ["totalBRL", "amountBRL", "quantidade", "amount"])}`);
    lines.push(`- Par: ${value(details, ["par", "pool"])}`);
    lines.push(`- Rendimento estimado: ${value(details, ["apy", "rendimento"])}`);
  } else if (operation === "renda_real") {
    lines.push(`- Investido: ${value(details, ["quantidade", "amount", "totalBRL"])}`);
    lines.push(`- Produto: ${value(details, ["produto", "product", "asset"])}`);
    lines.push(`- Rendimento estimado: ${value(details, ["apy", "rendimento"])}`);
  } else if (operation === "emprestar") {
    lines.push(`- Depositado: ${value(details, ["quantidade", "amount"])}`);
    lines.push(`- Juros estimados ao ano: ${value(details, ["apy", "juros"])}`);
  } else if (operation === "pegar_emprestado") {
    lines.push(`- Garantia: ${value(details, ["garantia", "collateral", "collateralAmount"])}`);
    lines.push(`- Valor recebido: ${value(details, ["valor", "amount", "borrowAmount"])}`);
    lines.push(`- Taxa de juros: ${value(details, ["taxa", "juros", "interest"])}`);
  } else {
    lines.push(`- Detalhes: ${value(details, ["summary", "produto", "product", "token", "amount"])}`);
  }

  const fee = value(details, ["whaileFeeBRL", "whaileFee"]);
  lines.push(`- Taxa Whaile: ${fee === "Não informado" ? "R$ 0,00" : fee}`);
  lines.push(`- Horário: ${completedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })} - ${completedAt.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}`);
  // Valores do extrato vêm da confirmação revisada; a prova on-chain é o Solscan.
  lines.push("- Valores: conforme a confirmação que você revisou (não é extrato on-chain detalhado).");
  if (txSignature) {
    lines.push("", `Ver no Solscan: https://solscan.io/tx/${txSignature}`);
  } else {
    lines.push("", "Assinatura on-chain não disponível — confira o saldo na carteira.");
  }
  lines.push("", "Seu saldo foi atualizado.");
  return lines.join("\n");
}
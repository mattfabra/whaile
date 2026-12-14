import type { ConfirmationData } from "@/hooks/useAlfredChat";
import { DEFAULT_LOCALE, readStoredLocale } from "@/lib/i18n/locale";
import { intlLocale, translate, type MessageKey } from "@/lib/i18n/messages";

const OPERATION_KEYS: Record<string, MessageKey> = {
  swap: "receipt.op.swap",
  comprar: "receipt.op.comprar",
  vender: "receipt.op.vender",
  staking: "receipt.op.staking",
  staking_resgate: "receipt.op.staking_resgate",
  liquidez: "receipt.op.liquidez",
  liquidez_resgate: "receipt.op.liquidez_resgate",
  renda_real: "receipt.op.renda_real",
  renda_real_resgate: "receipt.op.renda_real_resgate",
  emprestar: "receipt.op.emprestar",
  emprestar_resgate: "receipt.op.emprestar_resgate",
  pegar_emprestado: "receipt.op.pegar_emprestado",
  pagar_emprestimo: "receipt.op.pagar_emprestimo",
  adicionar_garantia: "receipt.op.adicionar_garantia",
};

const first = (details: Record<string, any>, keys: string[], notInformed: string) => {
  for (const key of keys) {
    const candidate = details[key];
    if (candidate !== undefined && candidate !== null && String(candidate).trim()) return String(candidate);
  }
  return notInformed;
};

export function generateAlfredOperationReceipt(data: ConfirmationData): string {
  const locale = readStoredLocale() || DEFAULT_LOCALE;
  const t = (key: MessageKey) => translate(locale, key);
  const numberLocale = intlLocale(locale);
  const notInformed = t("receipt.notInformed");
  const operation = data.operation || "";
  const details = data.details || {};
  const opKey = OPERATION_KEYS[operation];
  const label = opKey ? t(opKey) : operation || t("receipt.fallbackOp");
  const title = operation === "swap" ? t("receipt.swapDone") : `${label} ${t("receipt.doneSuffix")}`;
  const lines = [
    t("receipt.successLine").replace("{title}", title),
    "",
    t("receipt.statement"),
    t("receipt.operationLine").replace("{label}", label),
  ];

  if (["swap", "comprar", "vender"].includes(operation)) {
    lines.push(t("receipt.sent").replace("{value}", first(details, ["de", "from", "enviado", "fromAmount"], notInformed)));
    lines.push(t("receipt.received").replace("{value}", first(details, ["para", "to", "recebido", "toAmount"], notInformed)));
  } else if (operation === "staking") {
    lines.push(t("receipt.deposited").replace("{value}", first(details, ["quantidade", "amount"], notInformed)));
    lines.push(t("receipt.estimatedApyYear").replace("{value}", first(details, ["apy", "rendimento"], notInformed)));
  } else if (operation === "liquidez") {
    lines.push(t("receipt.deposited").replace("{value}", first(details, ["totalBRL", "amountBRL", "quantidade", "amount"], notInformed)));
    lines.push(t("receipt.pair").replace("{value}", first(details, ["par", "pool"], notInformed)));
    lines.push(t("receipt.estimatedYield").replace("{value}", first(details, ["apy", "rendimento"], notInformed)));
  } else if (operation === "renda_real") {
    lines.push(t("receipt.invested").replace("{value}", first(details, ["quantidade", "amount", "totalBRL"], notInformed)));
    lines.push(t("receipt.product").replace("{value}", first(details, ["produto", "product", "asset"], notInformed)));
    lines.push(t("receipt.estimatedYield").replace("{value}", first(details, ["apy", "rendimento"], notInformed)));
  } else if (operation === "emprestar") {
    lines.push(t("receipt.deposited").replace("{value}", first(details, ["quantidade", "amount"], notInformed)));
    lines.push(t("receipt.estimatedInterestYear").replace("{value}", first(details, ["apy", "juros"], notInformed)));
  } else if (operation === "pegar_emprestado") {
    lines.push(t("receipt.collateral").replace("{value}", first(details, ["garantia", "collateral", "collateralAmount"], notInformed)));
    lines.push(t("receipt.receivedValue").replace("{value}", first(details, ["valor", "amount", "borrowAmount"], notInformed)));
    lines.push(t("receipt.interestRate").replace("{value}", first(details, ["taxa", "juros", "interest"], notInformed)));
  } else {
    lines.push(t("receipt.details").replace("{value}", first(details, ["summary", "produto", "product", "token", "amount"], notInformed)));
  }

  const fee = first(details, ["whaileFeeBRL", "whaileFee"], notInformed);
  const now = new Date();
  lines.push(t("receipt.whaileFee").replace("{value}", fee === notInformed ? t("receipt.whaileFeeZero") : fee));
  lines.push(
    t("receipt.time")
      .replace("{time}", now.toLocaleTimeString(numberLocale, { hour: "2-digit", minute: "2-digit" }))
      .replace("{date}", now.toLocaleDateString(numberLocale)),
  );
  lines.push("", t("receipt.balanceUpdated"));
  return lines.join("\n");
}

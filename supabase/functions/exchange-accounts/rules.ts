export type Provider = "coinbase" | "binance";
export function assertPermissions(provider: Provider, flags: Record<string, unknown>) {
  const valid = provider === "coinbase"
    ? flags.can_view === true && flags.can_trade === true && flags.can_transfer === false
    : flags.enableReading === true && flags.enableSpotAndMarginTrading === true &&
      flags.enableWithdrawals === false && flags.enableInternalTransfer === false &&
      flags.permitsUniversalTransfer === false && flags.enableMargin === false &&
      flags.enableFutures === false && (flags.enableVanillaOptions === undefined || flags.enableVanillaOptions === false);
  if (!valid) throw new Error("Use uma chave com leitura e negociação à vista, sem transferências, saques, margem ou futuros. Permissões não verificadas bloqueiam a conexão.");
}
export function validBudget(value: string) {
  if (!/^\d{1,12}(\.\d{1,8})?$/.test(value) || Number(value) <= 0) throw new Error("Informe um valor positivo com até 8 casas decimais.");
  return value;
}
const units = (value: string) => {
  if (!/^\d+(\.\d{1,18})?$/.test(value)) throw new Error("Valor da corretora inválido.");
  const [whole, fraction = ""] = value.split(".");
  return BigInt(whole) * 10n ** 18n + BigInt(fraction.padEnd(18, "0"));
};
export function assertBudget(amount: string, available: string, increment?: string, minimum?: string, maximum?: string) {
  const n = units(validBudget(amount));
  if (n > units(available)) throw new Error("Saldo insuficiente na corretora.");
  if (increment && units(increment) > 0n && n % units(increment) !== 0n) throw new Error("O valor não respeita o incremento da corretora.");
  if (minimum && n < units(minimum)) throw new Error("Valor abaixo do mínimo da corretora.");
  if (maximum && units(maximum) > 0n && n > units(maximum)) throw new Error("Valor acima do máximo da corretora.");
}
export function sumDecimal(values: string[]) {
  const total = values.reduce((sum, value) => sum + units(value), 0n);
  return `${total / (10n ** 18n)}.${(total % (10n ** 18n)).toString().padStart(18, "0")}`;
}
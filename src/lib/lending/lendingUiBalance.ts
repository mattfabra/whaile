/** UI-only validation. Transaction builders, buffers and execution remain unchanged. */
export function lendingUiBalance(amount: number, balance: number | null, unavailable = false) {
  const validAmount = Number.isFinite(amount) && amount > 0;
  const knownBalance = !unavailable && balance !== null && Number.isFinite(balance) && balance >= 0;
  return {
    insufficient: validAmount && knownBalance && amount > balance,
    disabled: !validAmount || !knownBalance || amount > (balance ?? 0),
  };
}
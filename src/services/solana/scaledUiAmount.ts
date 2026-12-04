/**
 * Token-2022 ScaledUiAmount (extension type 25).
 * UI amount = raw_amount * multiplier / 10^decimals.
 * Never apply the multiplier twice: if the RPC already returned a scaled
 * uiAmount, callers must skip this path.
 */

export const SCALED_UI_AMOUNT_EXTENSION_TYPE = 25;
/** Mint base (82) + AccountType byte (1) + padding to 165 → TLV starts at 166. */
export const TOKEN_2022_TLV_START = 166;
export const SCALED_UI_AMOUNT_PAYLOAD_SIZE = 56;

export type ScaledUiAmountConfig = {
  multiplier: number;
  newMultiplier: number;
  newMultiplierEffectiveTimestamp: number;
};

/** Build a minimal Token-2022 mint buffer with only ScaledUiAmountConfig (for tests). */
export function buildScaledUiMintData(config: {
  multiplier: number;
  newMultiplier?: number;
  newMultiplierEffectiveTimestamp?: number;
}): Uint8Array {
  const payload = new Uint8Array(SCALED_UI_AMOUNT_PAYLOAD_SIZE);
  const view = new DataView(payload.buffer);
  // authority: 32 zero bytes = None
  view.setFloat64(32, config.multiplier, true);
  view.setBigInt64(40, BigInt(config.newMultiplierEffectiveTimestamp ?? 0), true);
  view.setFloat64(48, config.newMultiplier ?? config.multiplier, true);

  const data = new Uint8Array(TOKEN_2022_TLV_START + 4 + SCALED_UI_AMOUNT_PAYLOAD_SIZE);
  data[165] = 1; // AccountType::Mint
  const tlv = TOKEN_2022_TLV_START;
  viewOn(data).setUint16(tlv, SCALED_UI_AMOUNT_EXTENSION_TYPE, true);
  viewOn(data).setUint16(tlv + 2, SCALED_UI_AMOUNT_PAYLOAD_SIZE, true);
  data.set(payload, tlv + 4);
  return data;
}

function viewOn(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/** Parse ScaledUiAmountConfig from a Token-2022 mint account data buffer. */
export function parseScaledUiAmountConfig(data: Uint8Array | Buffer | null | undefined): ScaledUiAmountConfig | null {
  if (!data || data.length <= TOKEN_2022_TLV_START + 4) return null;
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (bytes[165] !== 1) return null; // not a mint

  let cursor = TOKEN_2022_TLV_START;
  const view = viewOn(bytes);
  while (cursor + 4 <= bytes.length) {
    const kind = view.getUint16(cursor, true);
    const len = view.getUint16(cursor + 2, true);
    cursor += 4;
    if (kind === 0 && len === 0) break;
    if (cursor + len > bytes.length) break;
    if (kind === SCALED_UI_AMOUNT_EXTENSION_TYPE && len >= SCALED_UI_AMOUNT_PAYLOAD_SIZE) {
      const base = cursor;
      return {
        multiplier: view.getFloat64(base + 32, true),
        newMultiplierEffectiveTimestamp: Number(view.getBigInt64(base + 40, true)),
        newMultiplier: view.getFloat64(base + 48, true),
      };
    }
    cursor += len;
  }
  return null;
}

/** Effective multiplier at `unixTimestamp` (seconds). */
export function effectiveScaledUiMultiplier(
  config: ScaledUiAmountConfig,
  unixTimestamp: number = Math.floor(Date.now() / 1000),
): number {
  const next = config.newMultiplier;
  const at = config.newMultiplierEffectiveTimestamp;
  const current = Number.isFinite(next) && unixTimestamp >= at ? next : config.multiplier;
  return Number.isFinite(current) && current > 0 ? current : 1;
}

export function parseScaledUiMultiplier(
  data: Uint8Array | Buffer | null | undefined,
  unixTimestamp?: number,
): number | null {
  const config = parseScaledUiAmountConfig(data);
  if (!config) return null;
  const multiplier = effectiveScaledUiMultiplier(config, unixTimestamp);
  return multiplier === 1 ? null : multiplier;
}

/**
 * True when RPC uiAmount already diverges from raw/10^decimals —
 * meaning the RPC (or prior step) already applied ScaledUiAmount.
 */
export function rpcUiAlreadyScaled(rawAmount: number, decimals: number, uiAmount: number): boolean {
  if (!(rawAmount > 0) || !Number.isFinite(uiAmount) || !Number.isFinite(rawAmount)) return false;
  const unscaled = rawAmount / 10 ** Math.max(0, decimals);
  if (!(unscaled > 0) || !Number.isFinite(unscaled)) return false;
  return Math.abs(uiAmount / unscaled - 1) > 1e-6;
}

/**
 * Display amount for a token balance.
 * - Prefer RPC ui when it is already scaled.
 * - Else, if a mint multiplier is provided, apply it once to the raw amount.
 * - Else fall back to RPC ui or raw/10^decimals.
 */
export function resolveScaledDisplayAmount(input: {
  rawAmount: number;
  decimals: number;
  rpcUiAmount?: number | null;
  mintMultiplier?: number | null;
}): number {
  const { rawAmount, decimals } = input;
  const rpcUi = input.rpcUiAmount;
  const multiplier = input.mintMultiplier;

  if (Number.isFinite(rpcUi as number) && rpcUiAlreadyScaled(rawAmount, decimals, rpcUi as number)) {
    return rpcUi as number;
  }

  const unscaled = rawAmount / 10 ** Math.max(0, decimals);
  if (Number.isFinite(multiplier as number) && (multiplier as number) > 0 && Number.isFinite(unscaled)) {
    // Apply exactly once from raw → UI.
    return unscaled * (multiplier as number);
  }

  if (Number.isFinite(rpcUi as number)) return rpcUi as number;
  return Number.isFinite(unscaled) ? unscaled : 0;
}

/**
 * Titan Developers Portal quote + VersionedTransaction assembly.
 * API key stays on the titan-proxy edge function.
 */
import {
  AddressLookupTableAccount,
  ComputeBudgetProgram,
  PublicKey,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from "@solana/web3.js";
import { getSolanaConnection } from "./rpc";

const SUPABASE_URL = "https://ugbpfywxmeiiouwjoowz.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVnYnBmeXd4bWVpaW91d2pvb3d6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyODA4NDYsImV4cCI6MjA2ODg1Njg0Nn0.RbOW0BZqu-HCSrV3I8xWvP4e6cdiXBFKDZwHlCfEfuc";

export interface TitanAltContents {
  p: string;
  a: string[];
}

export interface TitanInstructionWire {
  p: string;
  a: Array<{ p: string; s: boolean; w: boolean }>;
  d: string;
}

export interface TitanRouteWire {
  inAmount: number | string;
  outAmount: number | string;
  slippageBps?: number;
  steps?: Array<{ label?: string }>;
  instructions: TitanInstructionWire[];
  addressLookupTables: string[];
  computeUnitsSafe?: number;
  computeUnits?: number;
}

export interface TitanExecutableQuote {
  provider: string;
  route: TitanRouteWire;
  alts: TitanAltContents[];
  inputMint: string;
  outputMint: string;
  inputMintDecimals: number;
  outputMintDecimals: number;
}

function asUint64String(value: number | string): string {
  if (typeof value === "string") return value;
  if (!Number.isFinite(value)) return "0";
  return Math.trunc(value).toString();
}

export async function fetchTitanExecutableQuote(params: {
  inputMint: string;
  outputMint: string;
  amount: string;
  userPublicKey: string;
  slippageBps?: number;
}): Promise<TitanExecutableQuote | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/titan-proxy`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({
        params: {
          inputMint: params.inputMint,
          outputMint: params.outputMint,
          amount: params.amount,
          userPublicKey: params.userPublicKey,
          slippageBps: String(params.slippageBps ?? 50),
          numQuotes: "5",
          includeAltContents: "true",
        },
      }),
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.error || data.fallback) {
      console.warn("[Titan] Quote unavailable:", data?.error || response.status);
      return null;
    }

    const quotes = data.quotes as Record<string, TitanRouteWire> | undefined;
    if (!quotes || typeof quotes !== "object") return null;

    const winnerKey =
      data.metadata?.ExpectedWinner ||
      data.metadata?.expectedWinner ||
      Object.keys(quotes)[0];
    const route = winnerKey ? quotes[winnerKey] : undefined;
    if (!route?.instructions?.length) return null;

    return {
      provider: String(winnerKey || "Titan"),
      route,
      alts: Array.isArray(data.alts) ? data.alts : [],
      inputMint: String(data.inputMint || params.inputMint),
      outputMint: String(data.outputMint || params.outputMint),
      inputMintDecimals: Number(data.metadata?.inputMintDecimals ?? 9),
      outputMintDecimals: Number(data.metadata?.outputMintDecimals ?? 6),
    };
  } catch (err) {
    console.warn("[Titan] Quote failed:", err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function titanRouteLabels(route: TitanRouteWire, provider: string): string[] {
  const labels = (route.steps || [])
    .map((s) => String(s.label || "").trim())
    .filter(Boolean);
  const unique = [...new Set(labels)];
  if (unique.length) return [`Titan:${provider}`, ...unique];
  return [`Titan:${provider}`];
}

export function titanOutAmountRaw(route: TitanRouteWire): string {
  return asUint64String(route.outAmount);
}

export function titanInAmountRaw(route: TitanRouteWire): string {
  return asUint64String(route.inAmount);
}

export async function buildTitanSwapTransaction(
  executable: TitanExecutableQuote,
  userPublicKey: string,
): Promise<{ transaction: VersionedTransaction; blockhash: string; lastValidBlockHeight: number }> {
  const route = executable.route;
  const instructions = route.instructions.map(
    (ix) =>
      new TransactionInstruction({
        programId: new PublicKey(ix.p),
        keys: (ix.a || []).map((m) => ({
          pubkey: new PublicKey(m.p),
          isSigner: !!m.s,
          isWritable: !!m.w,
        })),
        data: Buffer.from(ix.d, "base64"),
      }),
  );

  if (!instructions.some((ix) => ix.programId.equals(ComputeBudgetProgram.programId))) {
    const units = Number(route.computeUnitsSafe || route.computeUnits || 300_000);
    instructions.unshift(ComputeBudgetProgram.setComputeUnitLimit({ units: Math.max(50_000, units) }));
  }

  const needed = new Set(route.addressLookupTables || []);
  let lookupTables: AddressLookupTableAccount[] = (executable.alts || [])
    .filter((t) => needed.has(t.p))
    .map(
      (t) =>
        new AddressLookupTableAccount({
          key: new PublicKey(t.p),
          state: {
            deactivationSlot: BigInt("18446744073709551615"),
            lastExtendedSlot: 0,
            lastExtendedSlotStartIndex: 0,
            addresses: (t.a || []).map((a) => new PublicKey(a)),
          },
        }),
    );

  const connection = getSolanaConnection();
  if (lookupTables.length === 0 && needed.size > 0) {
    const loaded = await Promise.all(
      [...needed].map(async (key) => {
        const res = await connection.getAddressLookupTable(new PublicKey(key));
        return res.value;
      }),
    );
    lookupTables = loaded.filter((x): x is AddressLookupTableAccount => !!x);
  }

  const fresh = await connection.getLatestBlockhash("confirmed");
  const message = new TransactionMessage({
    payerKey: new PublicKey(userPublicKey),
    recentBlockhash: fresh.blockhash,
    instructions,
  }).compileToV0Message(lookupTables);

  return {
    transaction: new VersionedTransaction(message),
    blockhash: fresh.blockhash,
    lastValidBlockHeight: fresh.lastValidBlockHeight,
  };
}

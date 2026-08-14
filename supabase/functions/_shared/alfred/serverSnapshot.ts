// Monta o snapshot de ativos do usuário no SERVIDOR, para canais que não são
// o site (WhatsApp, Telegram). Assim o Alfred enxerga saldo e posições em
// qualquer canal, sem depender do front enviar o contexto.

const SOL_MINT = "So11111111111111111111111111111111111111112";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";

export interface ServerSnapshot {
  walletStatus: "connected" | "disconnected";
  solBalance: number;
  tokens: Array<{ mint: string; symbol?: string; amount: number; decimals: number }>;
  positions?: Record<string, unknown>;
}

async function rpc(method: string, params: unknown[]): Promise<any> {
  const key = Deno.env.get("HELIUS_API_KEY");
  if (!key) return null;
  try {
    const res = await fetch(`https://mainnet.helius-rpc.com/?api-key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.result ?? null;
  } catch (e) {
    console.error("[serverSnapshot] rpc erro:", method, e);
    return null;
  }
}

async function fetchOnchain(wallet: string) {
  const [balance, spl, spl2022] = await Promise.all([
    rpc("getBalance", [wallet]),
    rpc("getTokenAccountsByOwner", [wallet, { programId: TOKEN_PROGRAM }, { encoding: "jsonParsed" }]),
    rpc("getTokenAccountsByOwner", [wallet, { programId: TOKEN_2022_PROGRAM }, { encoding: "jsonParsed" }]),
  ]);

  const solBalance = balance?.value ? Number(balance.value) / 1e9 : 0;
  const tokens: ServerSnapshot["tokens"] = [];

  for (const source of [spl, spl2022]) {
    for (const acc of source?.value || []) {
      const info = acc?.account?.data?.parsed?.info;
      const amount = Number(info?.tokenAmount?.uiAmount || 0);
      if (!info?.mint || amount <= 0) continue;
      tokens.push({
        mint: info.mint,
        amount,
        decimals: Number(info?.tokenAmount?.decimals ?? 0),
      });
    }
  }

  return { solBalance, tokens };
}

// deno-lint-ignore no-explicit-any
async function fetchPositions(admin: any, wallet: string) {
  const [staking, farming, rwa, borrows] = await Promise.all([
    admin.from("staking_deposits").select("type, amount_sol").eq("wallet_address", wallet),
    admin.from("farming_deposits").select("pool, amount_token_a, amount_token_b").eq("wallet_address", wallet),
    admin.from("rwa_investments").select("asset, amount_usdc, amount_brl, created_at").eq("wallet_address", wallet),
    admin.from("borrow_positions").select("collateral_token, collateral_amount, borrowed_token, borrowed_amount").eq("wallet_address", wallet),
  ]);

  const positions: Record<string, unknown> = {};

  const stakingRows = staking?.data || [];
  if (stakingRows.length) {
    const byType = new Map<string, number>();
    for (const r of stakingRows) {
      byType.set(r.type, (byType.get(r.type) || 0) + Number(r.amount_sol || 0));
    }
    positions.staking = [...byType.entries()].map(([type, sol]) => ({
      type: type === "premium" ? "premium" : "classic",
      tokenBalance: sol,
      solEquivalent: sol,
      principalSol: sol,
    }));
  }

  const farmingRows = farming?.data || [];
  if (farmingRows.length) {
    positions.farming = farmingRows.map((r: any) => ({
      pool: r.pool,
      amountA: Number(r.amount_token_a || 0),
      amountB: Number(r.amount_token_b || 0),
    }));
  }

  const rwaRows = rwa?.data || [];
  if (rwaRows.length) {
    positions.rwa = rwaRows
      .filter((r: any) => !String(r.asset || "").startsWith("KAMINO-LENDING"))
      .map((r: any) => ({
        asset: r.asset,
        amountUsdc: Number(r.amount_usdc || 0),
        amountBrl: r.amount_brl ? Number(r.amount_brl) : undefined,
        firstDepositAt: r.created_at,
      }));
    const lending = rwaRows.filter((r: any) => String(r.asset || "").startsWith("KAMINO-LENDING"));
    if (lending.length) {
      positions.lending = lending.map((r: any) => ({
        token: String(r.asset).replace("KAMINO-LENDING-", "") || "USDC",
        amount: Number(r.amount_usdc || 0),
      }));
    }
  }

  const borrowRows = borrows?.data || [];
  if (borrowRows.length) {
    positions.borrow = borrowRows.map((r: any) => ({
      token: r.borrowed_token,
      amount: Number(r.borrowed_amount || 0),
    }));
  }

  return Object.keys(positions).length ? positions : undefined;
}

export async function buildServerSnapshot(
  // deno-lint-ignore no-explicit-any
  admin: any,
  walletAddress?: string | null
): Promise<ServerSnapshot> {
  if (!walletAddress) {
    return { walletStatus: "disconnected", solBalance: 0, tokens: [] };
  }

  try {
    const [onchain, positions] = await Promise.all([
      fetchOnchain(walletAddress),
      fetchPositions(admin, walletAddress),
    ]);

    return {
      walletStatus: "connected",
      solBalance: onchain.solBalance,
      tokens: onchain.tokens,
      positions,
    };
  } catch (e) {
    console.error("[serverSnapshot] falhou:", e);
    return { walletStatus: "connected", solBalance: 0, tokens: [] };
  }
}

export { SOL_MINT };

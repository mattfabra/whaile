import { fetchUsdBrlRate } from "../fx.ts";
import { jupiterEarnSnapshot } from './jupiterEarnSnapshot.ts';
import { kaminoJlpSnapshot } from './kaminoJlpSnapshot.ts';

// Monta o snapshot de ativos do usuário no SERVIDOR, para canais que não são
// o site (WhatsApp, Telegram). Assim o Whaile enxerga saldo e posições em
// qualquer canal, sem depender do front enviar o contexto.

const SOL_MINT = "So11111111111111111111111111111111111111112";
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
// Caução de rent travada por cada posição Meteora. Ela sai do saldo livre,
// mas continua fazendo parte do patrimônio e volta no resgate.
const LIQUIDITY_RENT_DEPOSIT_SOL = 0.06;
const INVESTMENT_TOKENS: Record<string, { symbol: string; product: string }> = {
  '9BEcn9aPEmhSPbPQeFGjidRiEKki46fVQDyPpSQXPA2D': { symbol: 'jlUSDC', product: 'jupiter-earn-usdc-main' },
  "bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1": { symbol: "bSOL", product: "staking-classic" },
  "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn": { symbol: "jitoSOL", product: "staking-premium" },
  "A1KLoBrKBde8Ty9qtNQUtq3C2ortoC3u7twggz7sEto6": { symbol: "USDY", product: "ondo-dr" },
  "AvZZF1YaZDziPY2RCK4oJrRVrbN3mTD9NL24hPeaZeUj": { symbol: "syrupUSDC", product: "maple" },
  "5GgRAEmv8ZxF2PR5hY72Qs5x1bnQ6UK2RbTPoqJ3wSwW": { symbol: "PAXG", product: "gold" },
  "B8V6WVjPxW1UGwVDfxH2d2r8SyT4cqn7dQRK6XneVa7D": { symbol: "kUSDC", product: "kamino" },
  "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So": { symbol: "mSOL", product: "staking" },
};
const KNOWN_SYMBOLS: Record<string, string> = {
  [SOL_MINT]: "SOL",
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v": "USDC",
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB": "USDT",
  "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh": "WBTC",
  "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs": "WETH",
};

type Prices = Record<string, number>;

const JUP_QUOTE_HOSTS = ["https://api.jup.ag", "https://lite-api.jup.ag"];

// Cotação 1 token -> SOL (usa quote da Jupiter, mesma fonte do site).
async function quoteToSol(mint: string, decimals = 9): Promise<number | null> {
  const amount = String(10 ** decimals);
  const qs = new URLSearchParams({
    inputMint: mint,
    outputMint: SOL_MINT,
    amount,
    slippageBps: "50",
  });
  for (const host of JUP_QUOTE_HOSTS) {
    try {
      const res = await fetch(`${host}/swap/v1/quote?${qs}`, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const json = await res.json();
      const out = Number(json?.outAmount || 0);
      if (out > 0) return out / 1e9;
    } catch { /* tenta o próximo host */ }
  }
  return null;
}

// Taxa real dos LSTs (jitoSOL/bSOL valem cada vez mais SOL). Hardcode
// desatualizado fazia o Whaile do WhatsApp mostrar valores menores que o site.
async function fetchLstRates(): Promise<{ premium: number; classic: number }> {
  const [premium, classic] = await Promise.all([
    quoteToSol("J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn"),
    quoteToSol("bSo13r4TkiE4KumL71LsHTPpL2euBYLFx6h9HP3piy1"),
  ]);
  return {
    premium: premium && premium > 1 ? premium : 1.29,
    classic: classic && classic > 1 ? classic : 1.12,
  };
}

// Câmbio: fonte única compartilhada com morning-call e alfred-chat.
const fetchUsdBrl = fetchUsdBrlRate;

async function fetchMarketPrices(): Promise<{ prices: Prices; usdBrl: number }> {
  const key = Deno.env.get("CRYPTOCOMPARE_API_KEY");
  const headers = key ? { authorization: `Apikey ${key}` } : undefined;
  const [cryptoResult, usdBrl] = await Promise.all([
    fetch("https://min-api.cryptocompare.com/data/pricemulti?fsyms=SOL,BTC,ETH,PAXG&tsyms=USD", { headers, signal: AbortSignal.timeout(4500) })
      .then((response) => response.ok ? response.json() : {})
      .catch(() => ({})),
    fetchUsdBrl(),
  ]);
  const crypto = cryptoResult || {};
  let solUsd = Number(crypto?.SOL?.USD || 0);
  if (solUsd <= 0) {
    // Fallback: preço do SOL derivado de um quote SOL -> USDC.
    try {
      const qs = new URLSearchParams({
        inputMint: SOL_MINT,
        outputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        amount: "1000000000",
        slippageBps: "50",
      });
      const res = await fetch(`${JUP_QUOTE_HOSTS[0]}/swap/v1/quote?${qs}`, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const json = await res.json();
        solUsd = Number(json?.outAmount || 0) / 1e6;
      }
    } catch { /* mantém 0 */ }
  }
  return {
    prices: {
      SOL: solUsd,
      WBTC: Number(crypto?.BTC?.USD || 0),
      Bitcoin: Number(crypto?.BTC?.USD || 0),
      WETH: Number(crypto?.ETH?.USD || 0),
      Ethereum: Number(crypto?.ETH?.USD || 0),
      PAXG: Number(crypto?.PAXG?.USD || 0),
      USDC: 1, USDT: 1, USDY: 1, syrupUSDC: 1, kUSDC: 1,
    },
    usdBrl,
  };
}


export interface ServerSnapshot {
  walletStatus: "connected" | "disconnected";
  solBalance: number;
  tokens: Array<{ mint: string; symbol?: string; amount: number; decimals: number }>;
  positions?: Record<string, unknown>;
  portfolioTotals?: {
    walletUsd: number; walletBrl: number; positionsUsd: number;
    positionsBrl: number; totalUsd: number; totalBrl?: number;
  };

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

// Posição de empréstimo no Kamino lida on-chain (mesma rota que o site usa).
// Retorna null quando a leitura falha, para não apagar posição por engano.
async function fetchKaminoDeposits(
  wallet: string,
): Promise<Array<{ token: string; amount: number; valueUsd: number }> | null> {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/functions/v1/kamino-ktx`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify({ action: "obligation", wallet }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json?.warning) return null;
    if (!Array.isArray(json?.deposits)) return null;
    return json.deposits.map((d: any) => ({
      token: String(d?.token || "").toUpperCase(),
      amount: Number(d?.amount || 0),
      valueUsd: Number(d?.valueUsd || 0),
    }));
  } catch (e) {
    console.warn("[serverSnapshot] leitura Kamino falhou:", e);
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
  const investmentBalances: Record<string, { mint: string; symbol: string; product: string; amount: number }> = {};

  for (const source of [spl, spl2022]) {
    for (const acc of source?.value || []) {
      const info = acc?.account?.data?.parsed?.info;
      const amount = Number(info?.tokenAmount?.uiAmount || 0);
      if (!info?.mint || amount <= 0) continue;
      const investment = INVESTMENT_TOKENS[info.mint];
      if (investment) {
        investmentBalances[investment.product] = {
          mint: info.mint, symbol: investment.symbol, product: investment.product, amount,
        };
        continue;
      }
      tokens.push({
        mint: info.mint,
        symbol: KNOWN_SYMBOLS[info.mint],
        amount,
        decimals: Number(info?.tokenAmount?.decimals ?? 0),
      });
    }
  }

  return { solBalance, tokens, investmentBalances };
}

// deno-lint-ignore no-explicit-any
async function fetchPositions(
  admin: any,
  wallet: string,
  investmentBalances: Record<string, { mint: string; symbol: string; product: string; amount: number }>,
  prices: Prices,
  usdBrl: number,
) {
  const [staking, farming, rwa, borrows, lstRates] = await Promise.all([
    admin.from("staking_deposits").select("type, amount_sol, amount_brl, created_at").eq("wallet_address", wallet),
    admin.from("farming_deposits").select("pool, amount_token_a, amount_token_b, amount_brl, created_at").eq("wallet_address", wallet),
    admin.from("rwa_investments").select("asset, amount_usdc, amount_usdy, amount_brl, created_at").eq("wallet_address", wallet),
    admin.from("borrow_positions").select("collateral_token, collateral_amount, borrowed_token, borrowed_amount").eq("wallet_address", wallet),
    fetchLstRates(),
  ]);

  // Base de custo travada pelo app (mesma fonte dos cards do site).
  // Sem isso o WhatsApp recalculava o "investido" ao vivo e o rendimento
  // saía diferente do que o usuário vê na tela.
  const basisMap = new Map<string, number>();
  try {
    const { data: basisRows } = await admin
      .from("wallet_position_basis")
      .select("asset_key, invested_brl")
      .eq("wallet_address", wallet);
    for (const row of basisRows || []) {
      const value = Number((row as any).invested_brl || 0);
      if (value > 0) basisMap.set(String((row as any).asset_key), value);
    }
  } catch {
    /* sem base sincronizada: segue com o histórico do banco */
  }


  const positions: Record<string, unknown> = {};

  const stakingRows = staking?.data || [];
  if (stakingRows.length) {
    const byType = new Map<string, { sol: number; brl: number; firstAt?: string }>();
    for (const r of stakingRows) {
      const current = byType.get(r.type) || { sol: 0, brl: 0, firstAt: r.created_at };
      current.sol += Number(r.amount_sol || 0);
      current.brl += Number(r.amount_brl || 0);
      byType.set(r.type, current);
    }
    positions.staking = [...byType.entries()].map(([rawType, basis]) => {
      const type = rawType === "premium" ? "premium" : "classic";
      const chain = investmentBalances[`staking-${type}`];
      const lstRate = type === "premium" ? lstRates.premium : lstRates.classic;
      const tokenBalance = chain?.amount || 0;
      const solEquivalent = tokenBalance > 0 ? tokenBalance * lstRate : Math.max(0, basis.sol);
      const valueUsd = solEquivalent * (prices.SOL || 0);
      const valueBrl = valueUsd * usdBrl;
      const investedBrl = basisMap.get(`staking:${type}`) ?? (basis.brl > 0 ? basis.brl : undefined);
      // Mesmo motor dos cards: quando não há valor histórico em reais, o
      // rendimento vem da valorização on-chain do LST (saldo em SOL hoje menos
      // o principal depositado). Sem isso o WhatsApp mostrava sempre +R$ 0,00.
      const principalSol = Math.max(0, basis.sol);
      const onChainEarnSol = Math.max(0, solEquivalent - principalSol);
      const earningsUsd = investedBrl && usdBrl > 0
        ? valueUsd - investedBrl / usdBrl
        : onChainEarnSol * (prices.SOL || 0);
      return {
        type, tokenBalance,
        solEquivalent,
        valueUsd, valueBrl,
        principalSol, investedBrl,
        earningsSol: onChainEarnSol,
        earningsUsd,
        earningsBrl: earningsUsd * usdBrl,
        firstDepositAt: basis.firstAt,
      };

    }).filter((row) => row.tokenBalance > 0 || row.solEquivalent > 0);
  }

  const farmingRows = farming?.data || [];
  const liquidityRows = farmingRows.filter((r: any) => String(r.pool || "").startsWith("liq-"));
  const farmRows = farmingRows.filter((r: any) => !String(r.pool || "").startsWith("liq-"));
  if (farmRows.length) {
    positions.farming = farmRows.map((r: any) => {
      const pool = String(r.pool || "").replace(/^farm-/, "");
      const tokenASymbol = (pool.split("/")[0] || "").replace("Bitcoin", "WBTC").replace("Ethereum", "WETH");
      const tokenBSymbol = (pool.split("/")[1] || "").replace("Bitcoin", "WBTC").replace("Ethereum", "WETH");
      const amountA = Number(r.amount_token_a || 0);
      const amountB = Number(r.amount_token_b || 0);
      const valueUsd = amountA * (prices[tokenASymbol] || 0) + amountB * (prices[tokenBSymbol] || 0);
      return { pool: r.pool, tokenASymbol, tokenBSymbol, amountA, amountB, valueUsd, valueBrl: valueUsd * usdBrl };
    });
  }
  if (liquidityRows.length) {
    const grouped = new Map<string, any>();
    for (const r of liquidityRows) {
      const pool = String(r.pool).replace(/^liq-/, "");
      const current = grouped.get(pool) || { pool, amountA: 0, amountB: 0, investedBrl: 0, firstDepositAt: r.created_at };
      current.amountA += Number(r.amount_token_a || 0);
      current.amountB += Number(r.amount_token_b || 0);
      current.investedBrl += Number(r.amount_brl || 0);
      grouped.set(pool, current);
    }
    positions.liquidity = [...grouped.values()].map((row) => {
      const rawA = row.pool.split("/")[0] || "";
      const rawB = row.pool.split("/")[1] || "";
      const tokenASymbol = rawA.replace("Bitcoin", "WBTC").replace("Ethereum", "WETH");
      const tokenBSymbol = rawB.replace("Bitcoin", "WBTC").replace("Ethereum", "WETH");
      const valueUsd = row.amountA * (prices[tokenASymbol] || prices[rawA] || 0)
        + row.amountB * (prices[tokenBSymbol] || prices[rawB] || 0);
      const valueBrl = valueUsd * usdBrl;
      const investedBrlRow = basisMap.get(`liq:${row.pool}`) ?? Number(row.investedBrl || 0);
      return {
        ...row, investedBrl: investedBrlRow, tokenASymbol, tokenBSymbol, valueUsd, valueBrl,

        lockedRentSol: LIQUIDITY_RENT_DEPOSIT_SOL,
        // Caução (rent) NÃO entra no patrimônio: fica travada pela rede e não
        // aparece em exploradores como o Solscan. Contá-la inflava o total.
        portfolioValueUsd: valueUsd,

        earningsUsd: investedBrlRow > 0 && usdBrl > 0 ? valueUsd - investedBrlRow / usdBrl : 0,
        earningsBrl: investedBrlRow > 0 ? valueBrl - investedBrlRow : 0,
        feesA: 0, feesB: 0,
      };
    });
  }

  const rwaRows = rwa?.data || [];
  if (rwaRows.length) {
    positions.rwa = rwaRows
      .filter((r: any) => !String(r.asset || "").startsWith("KAMINO-LENDING"))
      .map((r: any) => {
        const productKey = String(r.asset).includes("ONDO") ? "ondo-dr"
          : String(r.asset).includes("MAPLE") ? "maple"
          : String(r.asset).includes("PAXG") ? "gold" : "kamino";
        const chain = investmentBalances[productKey];
        const tokenAmount = chain?.amount ?? Number(r.amount_usdy || 0);
        const tokenPrice = productKey === "gold" ? prices.PAXG || 0 : 1;
        const currentValueUsd = tokenAmount > 0 ? tokenAmount * tokenPrice : Number(r.amount_usdc || 0);
        const currentValueBrl = currentValueUsd * usdBrl;
        const amountBrl = basisMap.get(`rwa:${productKey}`)
          ?? (r.amount_brl ? Number(r.amount_brl) : undefined);
        // Sem base histórica em reais, o rendimento vem da valorização do
        // token em dólar (valor hoje menos o principal aportado em USDC).
        const principalUsd = Number(r.amount_usdc || 0);
        const yieldUsd = amountBrl && usdBrl > 0
          ? currentValueUsd - amountBrl / usdBrl
          : principalUsd > 0 ? currentValueUsd - principalUsd : 0;
        return {
        asset: r.asset,
        productKey,
        amountUsdc: principalUsd,
        tokenAmount,
        tokenMint: chain?.mint,
        amountBrl,
        currentValueUsd, currentValueBrl,
        yieldUsd,
        yieldBrl: yieldUsd * usdBrl,
        firstDepositAt: r.created_at,
        };

      });
  }

  // Empréstimos Kamino: a verdade é a posição on-chain (mesma leitura do site).
  // O banco entra só como base de custo, para calcular o rendimento. Assim,
  // depois de um resgate a posição some no WhatsApp na mesma hora.
  {
    const principalByToken = new Map<string, number>();
    for (const r of rwaRows) {
      const asset = String(r.asset || "");
      if (!asset.startsWith("KAMINO-LENDING")) continue;
      const token = asset.replace("KAMINO-LENDING-", "") || "USDC";
      principalByToken.set(token, (principalByToken.get(token) || 0) + Number(r.amount_usdc || 0));
    }

    const onchain = await fetchKaminoDeposits(wallet);
    if (onchain) {
      const rows = onchain
        .filter((d) => d.amount > 0)
        .map((d) => {
          // O principal nunca pode passar do que está na rede (registros
          // duplicados no banco inflavam a posição e zeravam o rendimento).
          const principal = Math.min(Math.max(0, principalByToken.get(d.token) || 0), d.amount);
          const valueUsd = d.valueUsd > 0 ? d.valueUsd : d.amount * (prices[d.token] || 0);
          const earningsAmount = principal > 0 ? Math.max(0, d.amount - principal) : 0;
          const earningsUsd = principal > 0 ? Math.max(0, valueUsd - principal * (prices[d.token] || 1)) : 0;
          return {
            token: d.token,
            amount: d.amount,
            valueUsd,
            valueBrl: valueUsd * usdBrl,
            principal,
            principalKnown: principal > 0,
            earningsAmount,
            earningsUsd,
            earningsBrl: earningsUsd * usdBrl,
          };
        });
      if (rows.length) positions.lending = rows;
    } else if (principalByToken.size) {
      // Sem leitura on-chain: cai para o principal do banco (nunca inventa rendimento).
      positions.lending = [...principalByToken.entries()]
        .filter(([, principal]) => principal > 0)
        .map(([token, principal]) => ({
          token,
          amount: principal,
          valueUsd: principal * (prices[token] || 1),
          valueBrl: principal * (prices[token] || 1) * usdBrl,
          principal,
          principalKnown: true,
          earningsAmount: 0,
          earningsUsd: 0,
          earningsBrl: 0,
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

  const jupiter = await jupiterEarnSnapshot(wallet, usdBrl, admin);
  if (jupiter.position) {
    positions.lending = [...(Array.isArray(positions.lending) ? positions.lending : []), jupiter.position];
  }
  if (jupiter.unavailable) positions.jupiterEarnReadUnavailable = true;
  const jlp = await kaminoJlpSnapshot(wallet, usdBrl, prices.USDC);
  if (jlp.position) positions.lending = [...(Array.isArray(positions.lending) ? positions.lending : []), jlp.position];
  if (jlp.unavailable) positions.kaminoJlpReadUnavailable = true;
  return Object.keys(positions).length ? positions : undefined;
}

// Foto canônica publicada pelo site (mesmo motor de cálculo dos cards).
// Enquanto ela estiver fresca, o servidor NÃO recalcula nada: é isso que
// garante que o Whaile do WhatsApp responda exatamente os números do site.
const CANONICAL_MAX_AGE_MS = 20 * 60 * 1000;

// Última atividade financeira registrada para a carteira. Se ela for mais
// nova que o snapshot publicado pelo site, o snapshot está desatualizado:
// era isso que fazia o Whaile dizer "você não tem essa posição" logo depois
// de uma operação feita pelo WhatsApp.
// deno-lint-ignore no-explicit-any
async function lastActivityAt(admin: any, wallet: string): Promise<number> {
  const latest = async (table: string, column: string) => {
    try {
      const { data } = await admin.from(table)
        .select(column)
        .eq("wallet_address", wallet)
        .order(column, { ascending: false })
        .limit(1)
        .maybeSingle();
      // deno-lint-ignore no-explicit-any
      const value = (data as any)?.[column];
      return value ? new Date(value).getTime() : 0;
    } catch {
      return 0;
    }
  };

  const stamps = await Promise.all([
    latest("pending_operations", "updated_at"),
    latest("rwa_investments", "created_at"),
    latest("staking_deposits", "created_at"),
    latest("farming_deposits", "created_at"),
    latest("borrow_positions", "created_at"),
  ]);
  try {
    const { data } = await admin.from('transactions').select('created_at')
      .contains('metadata', { wallet_address: wallet, productKey: 'jupiter-earn-usdc-main' })
      .eq('status', 'confirmed').order('created_at', { ascending: false }).limit(1).maybeSingle();
    if (data?.created_at) stamps.push(new Date(data.created_at).getTime());
  } catch { /* Legacy activity checks remain unchanged. */ }
  return Math.max(0, ...stamps.filter((n) => Number.isFinite(n)));
}

// deno-lint-ignore no-explicit-any
async function readCanonicalSnapshot(admin: any, walletAddress: string): Promise<ServerSnapshot | null> {
  try {
    const { data } = await admin
      .from("alfred_snapshots")
      .select("snapshot, updated_at")
      .eq("wallet_address", walletAddress)
      .maybeSingle();

    if (!data?.snapshot) return null;
    const publishedAt = new Date(data.updated_at || 0).getTime();
    const age = Date.now() - publishedAt;
    if (age > CANONICAL_MAX_AGE_MS) {
      console.log("[serverSnapshot] snapshot canônico velho:", Math.round(age / 60000), "min");
      return null;
    }
    const activityAt = await lastActivityAt(admin, walletAddress);
    if (activityAt > publishedAt) {
      console.log("[serverSnapshot] snapshot canônico anterior à última operação — recalculando");
      return null;
    }
    const snap = data.snapshot as ServerSnapshot;
    // Normalize older canonical photos without revaluing or changing operations.
    const legacy = Array.isArray(snap.positions?.rwa) ? snap.positions.rwa.filter((p: any) => p.productKey === 'jupiter-earn-usdc-main') : [];
    if (legacy.length && snap.positions) {
      snap.positions.rwa = snap.positions.rwa.filter((p: any) => p.productKey !== 'jupiter-earn-usdc-main');
      const lending = Array.isArray(snap.positions.lending) ? snap.positions.lending : [];
      snap.positions.lending = [...lending, ...legacy.filter(() => !lending.some((p: any) => p.productKey === 'jupiter-earn-usdc-main')).map((p: any) => ({
        productKey: p.productKey, token: 'USDC', amount: p.amountUsdc, valueUsd: p.currentValueUsd, valueBrl: p.currentValueBrl,
        apy: p.apy, principalKnown: false,
      }))];
    }
    if (snap?.walletStatus !== "connected") return null;
    console.log("[serverSnapshot] usando snapshot canônico do site");
    return snap;
  } catch (e) {
    console.warn("[serverSnapshot] leitura canônica falhou:", e);
    return null;
  }
}


export async function buildServerSnapshot(
  // deno-lint-ignore no-explicit-any
  admin: any,
  walletAddress?: string | null
): Promise<ServerSnapshot> {
  if (!walletAddress) {
    return { walletStatus: "disconnected", solBalance: 0, tokens: [] };
  }

  const canonical = await readCanonicalSnapshot(admin, walletAddress);
  if (canonical) return canonical;

  try {
    const [onchain, market] = await Promise.all([fetchOnchain(walletAddress), fetchMarketPrices()]);
    const positions = await fetchPositions(
      admin, walletAddress, onchain.investmentBalances, market.prices, market.usdBrl,
    );
    const walletUsd = onchain.solBalance * (market.prices.SOL || 0)
      + onchain.tokens.reduce((sum, token) => sum + token.amount * (market.prices[token.symbol || ""] || 0), 0);
    const positionGroups = positions || {};
    const positionsUsd = Object.values(positionGroups).flatMap((rows) => Array.isArray(rows) ? rows : [])
      .reduce((sum, row: any) => sum + Number(row.portfolioValueUsd ?? row.valueUsd ?? row.currentValueUsd ?? 0), 0);
    const walletBrl = walletUsd * market.usdBrl;
    const positionsBrl = positionsUsd * market.usdBrl;

    // O total é SEMPRE carteira + posições calculadas agora. Antes ele podia vir
    // de um total salvo pela Home (até 30 min atrás): depois de um resgate, a
    // carteira e as posições eram recalculadas mas o total continuava o antigo,
    // e a soma nem batia com as partes mostradas ao usuário.
    const canonicalTotalUsd = walletUsd + positionsUsd;

    const hasFx = market.usdBrl > 0;

    return {
      walletStatus: "connected",
      solBalance: onchain.solBalance,
      tokens: onchain.tokens,
      positions,
      portfolioTotals: {
        walletUsd, walletBrl, positionsUsd, positionsBrl,
        totalUsd: canonicalTotalUsd,
        // Sem câmbio confiável, não enviamos BRL: melhor omitir do que dizer R$ 0,00.
        totalBrl: hasFx ? canonicalTotalUsd * market.usdBrl : undefined,
      },
    };

  } catch (e) {
    console.error("[serverSnapshot] falhou:", e);
    return { walletStatus: "connected", solBalance: 0, tokens: [] };
  }
}

export { SOL_MINT };

import { SignJWT, importPKCS8, importJWK } from "npm:jose@5.10.0";
import { assertPermissions, assertBudget, sumDecimal, type Credentials, type Provider } from "./security.ts";

type Json = Record<string, any>;
export type Balance = { currency: string; available: string; held: string };
export class ExchangeFailure extends Error {
  constructor(public status: number, public ambiguous: boolean) {
    super(status === 401 || status === 403 ? "A corretora recusou a chave ou as permissões. Verifique a configuração." : status === 429 ? "A corretora está limitando consultas. Aguarde antes de tentar novamente." : "A corretora não confirmou a solicitação. Consulte o estado antes de tentar novamente.");
  }
}

export class ExchangeClient {
  constructor(public provider: Provider, private credentials: Credentials) {}
  async request(method: "GET" | "POST", path: string, params: Record<string, string> = {}, body?: Json): Promise<Json> {
    const allowed = this.provider === "coinbase"
      ? /^\/api\/v3\/brokerage\/(key_permissions|accounts|products\/[A-Z0-9-]+|orders(?:\/preview|\/historical\/[A-Za-z0-9-]+)?)$/.test(path)
      : /^\/(api\/v3\/(account|exchangeInfo|ticker\/price|order(?:\/test)?)|sapi\/v1\/account\/apiRestrictions)$/.test(path);
    if (!allowed || (method === "POST" && !path.includes("/orders") && !path.includes("/order"))) throw new Error("Operação de corretora não permitida.");
    const query = new URLSearchParams(params);
    let url: string;
    const headers: Record<string, string> = {};
    if (this.provider === "coinbase") {
      const secret = this.credentials.secret.replace(/\\n/g, "\n");
      let key: CryptoKey | Uint8Array;
      let algorithm: string;
      if (secret.includes("BEGIN PRIVATE KEY")) {
        algorithm = "ES256";
        key = await importPKCS8(secret, algorithm);
      } else if (secret.includes("BEGIN EC PRIVATE KEY")) {
        throw new Error("Use uma chave CDP Ed25519 ou ECDSA no formato PKCS#8. Este formato antigo não é aceito.");
      } else {
        const bytes = Uint8Array.from(atob(secret), c => c.charCodeAt(0));
        if (bytes.length !== 64) throw new Error("Formato de chave CDP inválido.");
        const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
        algorithm = "EdDSA";
        key = await importJWK({ kty: "OKP", crv: "Ed25519", d: b64url(bytes.slice(0, 32)), x: b64url(bytes.slice(32)) }, algorithm);
      }
      const nonce = crypto.randomUUID().replace(/-/g, "");
      headers.Authorization = `Bearer ${await new SignJWT({ uri: `${method} api.coinbase.com${path}` }).setProtectedHeader({ alg: algorithm, kid: this.credentials.apiKey, nonce }).setSubject(this.credentials.apiKey).setIssuer("cdp").setNotBefore(Math.floor(Date.now() / 1000)).setExpirationTime("2m").sign(key)}`;
      url = `https://api.coinbase.com${path}${query.size ? `?${query}` : ""}`;
      headers["Content-Type"] = "application/json";
    } else {
      const publicRead = path === "/api/v3/exchangeInfo" || path === "/api/v3/ticker/price";
      headers["X-MBX-APIKEY"] = this.credentials.apiKey;
      if (!publicRead) {
        query.set("timestamp", String(Date.now())); query.set("recvWindow", "5000");
        const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(this.credentials.secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
        const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(query.toString())));
        query.set("signature", Array.from(signature, b => b.toString(16).padStart(2, "0")).join(""));
      }
      url = `https://api.binance.com${path}?${query}`;
    }
    let response: Response;
    try { response = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(12000) }); }
    catch { throw new ExchangeFailure(0, method === "POST" && (path.endsWith("/orders") || path.endsWith("/order"))); }
    if (!response.ok) {
      await response.text();
      // Never return raw provider bodies: they can contain identifiers or credential material.
      throw new ExchangeFailure(response.status, response.status >= 500 && method === "POST");
    }
    try { return await response.json(); } catch { throw new ExchangeFailure(502, method === "POST"); }
  }
  async permissions() {
    const flags = await this.request("GET", this.provider === "coinbase" ? "/api/v3/brokerage/key_permissions" : "/sapi/v1/account/apiRestrictions");
    assertPermissions(this.provider, flags);
  }
  async balances(): Promise<Balance[]> {
    if (this.provider === "binance") {
      const account = await this.request("GET", "/api/v3/account", { omitZeroBalances: "true" });
      if (account.canTrade !== true || !Array.isArray(account.balances)) throw new Error("Saldos da corretora indisponíveis.");
      return account.balances.map((b: Json) => ({ currency: String(b.asset), available: String(b.free), held: String(b.locked) }));
    }
    const all: Balance[] = []; let cursor = ""; const visited = new Set<string>();
    for (let i = 0; i < 20; i++) {
      const page = await this.request("GET", "/api/v3/brokerage/accounts", { limit: "250", ...(cursor ? { cursor } : {}) });
      if (!Array.isArray(page.accounts)) throw new Error("Saldos da corretora indisponíveis.");
      for (const a of page.accounts) all.push({ currency: String(a.currency), available: String(a.available_balance?.value ?? "0"), held: String(a.hold?.value ?? "0") });
      if (page.has_next === false) return all;
      if (!page.has_next || typeof page.cursor !== "string" || !page.cursor || visited.has(page.cursor)) throw new Error("A corretora não retornou os saldos completos.");
      cursor = page.cursor; visited.add(cursor);
    }
    throw new Error("Conta com muitos saldos. Consulta incompleta bloqueada.");
  }
  async preview(asset: string, quote: string, amount: string, clientId: string) {
    await this.permissions();
    const balances = await this.balances();
    const available = sumDecimal(balances.filter(b => b.currency === quote).map(b => b.available));
    assertBudget(amount, available);
    if (asset === quote) throw new Error("Escolha moedas diferentes.");
    if (this.provider === "coinbase") {
      const product = `${asset}-${quote}`;
      const info = await this.request("GET", `/api/v3/brokerage/products/${product}`);
      if (info.is_disabled || info.trading_disabled || info.cancel_only || info.limit_only || info.post_only || info.product_type !== "SPOT") throw new Error("Par indisponível para compra à vista.");
      assertBudget(amount, available, info.quote_increment, info.quote_min_size, info.quote_max_size);
      if (typeof info.quote_increment !== "string" || typeof info.quote_min_size !== "string") throw new Error("A corretora não retornou as regras completas do par.");
      const order = { product_id: product, side: "BUY", order_configuration: { market_market_ioc: { quote_size: amount } } };
      const preview = await this.request("POST", "/api/v3/brokerage/orders/preview", {}, order);
      if (preview.errs?.length || !preview.preview_id) throw new Error("A corretora não aprovou a revisão da compra.");
      if (typeof preview.commission_total !== "string") throw new Error("A corretora não retornou as taxas da revisão.");
      assertBudget(sumDecimal([amount, preview.commission_total]), available);
      return { product, quote, amount, asset, estimatedQuantity: String(preview.base_size ?? ""), estimatedFee: String(preview.commission_total ?? ""), order: { ...order, client_order_id: clientId, preview_id: preview.preview_id } };
    }
    const product = `${asset}${quote}`;
    const info = await this.request("GET", "/api/v3/exchangeInfo", { symbol: product });
    const symbol = info.symbols?.[0];
    if (!symbol || symbol.status !== "TRADING" || symbol.isSpotTradingAllowed !== true || symbol.quoteOrderQtyMarketAllowed !== true) throw new Error("Par indisponível para compra à vista.");
    // Binance validates the current market filters read-only. This is not a price guarantee.
    const order = { symbol: product, side: "BUY", type: "MARKET", quoteOrderQty: amount, newClientOrderId: clientId.replace(/-/g, ""), newOrderRespType: "FULL" };
    await this.request("POST", "/api/v3/order/test", order);
    const ticker = await this.request("GET", "/api/v3/ticker/price", { symbol: product });
    const price = Number(ticker.price);
    if (!Number.isFinite(price) || price <= 0) throw new Error("Preço da corretora indisponível.");
    return { product, quote, amount, asset, estimatedQuantity: String(Number(amount) / price), estimatedFee: "", order };
  }
  async submit(order: Json): Promise<string> {
    await this.permissions();
    const result = this.provider === "coinbase" ? await this.request("POST", "/api/v3/brokerage/orders", {}, order) : await this.request("POST", "/api/v3/order", order);
    if (this.provider === "coinbase") {
      if (result.success !== true || !result.success_response?.order_id) throw new ExchangeFailure(502, true);
      return String(result.success_response.order_id);
    }
    if (!result.orderId) throw new ExchangeFailure(502, true);
    return String(result.orderId);
  }
  async reconcile(product: string, clientId: string, orderId?: string): Promise<{ status: "completed" | "unknown"; orderId?: string }> {
    // Read only: never resend an ambiguous submission.
    try {
      if (this.provider === "coinbase") {
        if (!orderId) return { status: "unknown" };
        const result = await this.request("GET", `/api/v3/brokerage/orders/historical/${orderId}`);
        return result.order?.order_id ? { status: "completed", orderId: String(result.order.order_id) } : { status: "unknown" };
      }
      const result = await this.request("GET", "/api/v3/order", { symbol: product, origClientOrderId: clientId.replace(/-/g, "") });
      return result.orderId ? { status: "completed", orderId: String(result.orderId) } : { status: "unknown" };
    } catch { return { status: "unknown" }; }
  }
}
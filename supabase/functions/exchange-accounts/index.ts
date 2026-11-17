import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.23.8";
import { decryptCredentials, encryptCredentials, validBudget, sumDecimal, assertBudget } from "./security.ts";
import { ExchangeClient, ExchangeFailure } from "./providers.ts";

const providerSchema = z.enum(["coinbase", "binance"]);
const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("list") }),
  z.object({ action: z.literal("connect"), provider: providerSchema, apiKey: z.string().trim().min(16).max(300), secret: z.string().min(16).max(6000) }),
  z.object({ action: z.literal("disconnect"), provider: providerSchema }),
  z.object({ action: z.literal("balances"), provider: providerSchema.optional() }),
  z.object({ action: z.literal("prepare"), provider: providerSchema, asset: z.string().regex(/^[A-Z0-9]{2,12}$/), quote: z.enum(["USD", "USDC", "USDT", "BRL"]), amount: z.string().max(24) }),
  z.object({ action: z.literal("approve"), reviewId: z.string().uuid(), approved: z.literal(true) }),
  z.object({ action: z.literal("cancel"), reviewId: z.string().uuid() }),
  z.object({ action: z.literal("status"), reviewId: z.string().uuid() }),
]);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  let claimedReview: string | undefined;
  let db: ReturnType<typeof createClient> | undefined;
  let userId: string | undefined;
  try {
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !anon || !service) return json({ error: "Conexão segura de corretoras indisponível." }, 503);
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "Entre na sua conta para conectar uma corretora." }, 401);
    const scoped = createClient(url, anon, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: { user }, error: authError } = await scoped.auth.getUser();
    if (authError || !user) return json({ error: "Sessão inválida. Entre novamente." }, 401);
    userId = user.id;
    db = createClient(url, service, { auth: { persistSession: false } });
    const parsed = requestSchema.safeParse(await req.json());
    if (!parsed.success) return json({ error: "Solicitação inválida. Confira os campos." }, 400);
    const input = parsed.data;
    // Fail closed until authenticated provider contract/permission checks are completed.
    // Connecting and read-only balances remain available; never send unverified real orders.
    if (input.action === "prepare" || input.action === "approve") return json({ error: "Compras em corretoras ainda estão em validação de segurança. Nenhuma ordem foi enviada. Você pode conectar sua conta e consultar saldos." }, 503);
    if (input.action === "list") {
      const { data, error } = await db.from("exchange_connections").select("provider,updated_at").eq("user_id", user.id);
      if (error) throw new Error("Não foi possível consultar suas conexões.");
      return json({ connections: data });
    }
    if (input.action === "disconnect") {
      const { data: pending, error: pendingError } = await db.from("exchange_trade_reviews").select("id").eq("user_id", user.id).eq("provider", input.provider).in("status", ["executing", "unknown"]).limit(1);
      if (pendingError || pending?.length) return json({ error: "Há uma ordem com confirmação pendente. Verifique a corretora antes de desconectar." }, 409);
      const { error } = await db.from("exchange_connections").delete().eq("user_id", user.id).eq("provider", input.provider);
      if (error) throw new Error("Não foi possível desconectar a corretora.");
      return json({ disconnected: true });
    }
    if (input.action === "connect") {
      const { data: pending, error: pendingError } = await db.from("exchange_trade_reviews").select("id").eq("user_id", user.id).eq("provider", input.provider).in("status", ["executing", "unknown"]).limit(1);
      if (pendingError || pending?.length) return json({ error: "Há uma ordem com confirmação pendente. Verifique a corretora antes de substituir a chave." }, 409);
      const credentials = { apiKey: input.apiKey, secret: input.secret };
      const client = new ExchangeClient(input.provider, credentials);
      await client.permissions();
      const balances = await client.balances();
      const ciphertext = await encryptCredentials(credentials, user.id, input.provider);
      // Replacing keys invalidates pending reviews, not existing provider orders.
      const { data: previous } = await db.from("exchange_connections").select("id").eq("user_id", user.id).eq("provider", input.provider).maybeSingle();
      if (previous) {
        const { error } = await db.from("exchange_trade_reviews").update({ status: "cancelled" }).eq("user_id", user.id).eq("connection_id", previous.id).eq("status", "review");
        if (error) throw new Error("Não foi possível invalidar revisões anteriores.");
      }
      const { error } = await db.from("exchange_connections").upsert({ user_id: user.id, provider: input.provider, credentials_ciphertext: ciphertext }, { onConflict: "user_id,provider" });
      if (error) throw new Error("Não foi possível salvar a conexão segura.");
      return json({ connected: true, provider: input.provider, balances });
    }
    if (input.action === "balances" || input.action === "prepare") {
      if (input.action === "prepare") {
        const { data: pending, error: pendingError } = await db.from("exchange_trade_reviews").select("id").eq("user_id", user.id).eq("provider", input.provider).in("status", ["executing", "unknown"]).limit(1);
        if (pendingError || pending?.length) return json({ error: "Há uma ordem com confirmação pendente. Verifique a corretora antes de solicitar outra compra." }, 409);
      }
      let query = db.from("exchange_connections").select("id,provider,credentials_ciphertext,updated_at").eq("user_id", user.id);
      if (input.provider) query = query.eq("provider", input.provider);
      const { data: connections, error } = await query;
      if (error) throw new Error("Não foi possível consultar a conexão.");
      if (input.action === "balances") {
        const accounts = await Promise.all((connections ?? []).map(async connection => {
          try {
            const client = new ExchangeClient(connection.provider, await decryptCredentials(connection.credentials_ciphertext, user.id, connection.provider));
            await client.permissions();
            return { provider: connection.provider, balances: await client.balances(), at: new Date().toISOString() };
          } catch { return { provider: connection.provider, balances: [], error: "Não foi possível verificar saldo ou permissões. Confira sua chave na corretora." }; }
        }));
        return json({ accounts });
      }
      const connection = connections?.[0];
      if (!connection) return json({ error: "Conecte essa corretora na Carteira primeiro." }, 409);
      validBudget(input.amount);
      const client = new ExchangeClient(input.provider, await decryptCredentials(connection.credentials_ciphertext, user.id, input.provider));
      const id = crypto.randomUUID();
      const preview = await client.preview(input.asset, input.quote, input.amount, id);
      const expiresAt = new Date(Date.now() + 120000).toISOString();
      const { error: saveError } = await db.from("exchange_trade_reviews").insert({ id, user_id: user.id, connection_id: connection.id, provider: input.provider, product: preview.product, quote_amount: input.amount, quote_currency: input.quote, preview: { ...preview, connectionVersion: connection.updated_at }, expires_at: expiresAt });
      if (saveError) throw new Error("Não foi possível guardar a revisão. Nenhuma compra foi enviada.");
      const { order: _order, ...safePreview } = preview;
      return json({ review: { id, provider: input.provider, ...safePreview, expiresAt, status: "review" } });
    }
    const { data: review, error: reviewError } = await db.from("exchange_trade_reviews").select("*").eq("user_id", user.id).eq("id", input.reviewId).maybeSingle();
    if (reviewError || !review) return json({ error: "Revisão não encontrada." }, 404);
    if (input.action === "cancel") {
      const { error } = await db.from("exchange_trade_reviews").update({ status: "cancelled" }).eq("id", review.id).eq("user_id", user.id).eq("status", "review");
      if (error) throw new Error("Não foi possível cancelar a revisão.");
      return json({ status: review.status === "review" ? "cancelled" : review.status });
    }
    if (input.action === "status") {
      if (["executing", "unknown"].includes(review.status) && new Date(review.updated_at).getTime() < Date.now() - 15000) {
        const { data: connection } = await db.from("exchange_connections").select("*").eq("id", review.connection_id).eq("user_id", user.id).maybeSingle();
        if (connection) {
          const client = new ExchangeClient(review.provider, await decryptCredentials(connection.credentials_ciphertext, user.id, review.provider));
          const state = await client.reconcile(review.product, review.id, review.provider_order_id);
          if (state.status === "completed") {
            await db.from("exchange_trade_reviews").update({ status: "completed", provider_order_id: state.orderId }).eq("id", review.id).eq("user_id", user.id);
            return json(state);
          }
        }
      }
      return json({ status: review.status, orderId: review.provider_order_id });
    }
    if (review.status !== "review") return json({ status: review.status, orderId: review.provider_order_id });
    if (new Date(review.expires_at).getTime() <= Date.now()) return json({ error: "Revisão expirada. Solicite uma nova antes de aprovar." }, 409);
    const { data: connection } = await db.from("exchange_connections").select("*").eq("id", review.connection_id).eq("user_id", user.id).maybeSingle();
    if (!connection || connection.updated_at !== review.preview.connectionVersion) return json({ error: "A conexão mudou. Solicite uma nova revisão." }, 409);
    const client = new ExchangeClient(review.provider, await decryptCredentials(connection.credentials_ciphertext, user.id, review.provider));
    const balances = await client.balances();
    const available = sumDecimal(balances.filter(b => b.currency === review.quote_currency).map(b => b.available));
    assertBudget(sumDecimal([review.quote_amount, review.preview.estimatedFee || "0"]), available);
    // Revalidate current product/filter rules using the same approved budget, without submitting.
    const current = await client.preview(review.preview.asset, review.quote_currency, review.quote_amount, review.id);
    if (current.estimatedFee !== review.preview.estimatedFee) return json({ error: "As taxas da corretora mudaram. Solicite uma nova revisão." }, 409);
    await client.permissions();
    // Conditional update is the durable one-shot approval claim. No automatic replay.
    const { data: claimed, error: claimError } = await db.from("exchange_trade_reviews").update({ status: "executing" }).eq("id", review.id).eq("user_id", user.id).eq("status", "review").gt("expires_at", new Date().toISOString()).select("id").maybeSingle();
    if (claimError) throw new Error("Não foi possível confirmar a revisão.");
    if (!claimed) return json({ error: "Esta revisão já foi usada ou expirou." }, 409);
    claimedReview = review.id;
    const orderId = await client.submit(current.order);
    const { error: saveError } = await db.from("exchange_trade_reviews").update({ status: "completed", provider_order_id: orderId }).eq("id", review.id).eq("user_id", user.id);
    if (saveError) throw new ExchangeFailure(0, true);
    return json({ status: "completed", orderId });
  } catch (error) {
    if (claimedReview && db && userId) await db.from("exchange_trade_reviews").update({ status: error instanceof ExchangeFailure && error.ambiguous ? "unknown" : "failed" }).eq("id", claimedReview).eq("user_id", userId);
    // No credentials, provider URLs, response bodies or request payloads are logged.
    const safe = error instanceof ExchangeFailure ? error.message : error instanceof Error && /^(Use uma chave|Informe um valor|Valor |O valor|Saldo insuficiente|Par indisponível|Escolha moedas|A corretora|Saldos da corretora|Formato de chave|Use uma chave CDP|Coinbase|Conexão segura|Não foi possível|Conta com muitos|Preço da corretora)/.test(error.message) ? error.message : "Não foi possível concluir a solicitação da corretora.";
    return json({ error: safe, ...(claimedReview ? { status: error instanceof ExchangeFailure && error.ambiguous ? "unknown" : "failed" } : {}) }, 400);
  }
});
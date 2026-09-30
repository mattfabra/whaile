// alfred-claude-chat — motor experimental paralelo (Anthropic Claude).
// NÃO substitui o alfred-chat (OpenAI/Lovable Gateway): é uma rota isolada
// para comparar latência e precisão. Operações DeFi saem em MODO DRY-RUN:
// o Claude chama tools, os parâmetros são convertidos no JSON canônico
// `confirmation_required` (mesmos nomes de campos do motor atual) marcado
// com dryRun:true — o frontend mostra a prévia e NUNCA executa.

import { buildCorsHeaders } from "../_shared/cors.ts";

const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-haiku-4-5";
const MAX_TOOL_ROUNDS = 4;

// ---------------------------------------------------------------------------
// Tools (input_schema) — nomes de parâmetros idênticos ao JSON canônico atual.
// ---------------------------------------------------------------------------
const TOOLS = [
  {
    name: "swap",
    description:
      "Trocar um token por outro (ex: SOL por USDC, comprar/vender xStocks como AAPLx). Use quando o usuário pedir troca, swap, compra ou venda de moedas. Gírias: 'trocar', 'converter', 'comprar', 'vender'.",
    input_schema: {
      type: "object",
      properties: {
        fromToken: { type: "string", description: "Símbolo do token de origem (ex: SOL, USDC, BTC, TSLAx)" },
        fromAmount: { type: "string", description: "Quantidade do token de origem, em unidades do token (nunca em BRL)" },
        toToken: { type: "string", description: "Símbolo do token de destino" },
      },
      required: ["fromToken", "fromAmount", "toToken"],
    },
  },
  {
    name: "staking",
    description: "Aplicar SOL no Rendimento Clássico ou Premium (staking).",
    input_schema: {
      type: "object",
      properties: {
        stakingType: { type: "string", enum: ["classic", "premium"] },
        amountSol: { type: "string", description: "Quantidade em SOL" },
      },
      required: ["stakingType", "amountSol"],
    },
  },
  {
    name: "unstaking",
    description: "Resgatar SOL do Rendimento Clássico ou Premium.",
    input_schema: {
      type: "object",
      properties: {
        stakingType: { type: "string", enum: ["classic", "premium"] },
        amountSol: { type: "string", description: "Quantidade em SOL (vazio se fullWithdraw)" },
        fullWithdraw: { type: "boolean" },
      },
      required: ["stakingType", "fullWithdraw"],
    },
  },
  {
    name: "liquidez",
    description: "Adicionar liquidez em um par (zap-in). Pagamento sempre em SOL, USDC ou USDT.",
    input_schema: {
      type: "object",
      properties: {
        poolKey: { type: "string", description: "Par no formato X/Y (ex: SOL/USDC)" },
        sourceToken: { type: "string", enum: ["SOL", "USDC", "USDT"] },
        amountToken: { type: "string", description: "Quantidade no token de pagamento (vazio se amountBRL)" },
        amountBRL: { type: "string", description: "Valor em reais (vazio se amountToken)" },
      },
      required: ["poolKey", "sourceToken"],
    },
  },
  {
    name: "liquidez_resgate",
    description: "Resgatar toda a liquidez de um par.",
    input_schema: {
      type: "object",
      properties: { poolKey: { type: "string", description: "Par no formato X/Y" } },
      required: ["poolKey"],
    },
  },
  {
    name: "emprestar",
    description: "Emprestar (lending) SOL ou USDT no Kamino. APENAS SOL e USDT.",
    input_schema: {
      type: "object",
      properties: {
        token: { type: "string", enum: ["SOL", "USDT"] },
        amount: { type: "string" },
      },
      required: ["token", "amount"],
    },
  },
  {
    name: "emprestar_resgate",
    description: "Resgatar lending de SOL ou USDT do Kamino.",
    input_schema: {
      type: "object",
      properties: {
        token: { type: "string", enum: ["SOL", "USDT"] },
        amount: { type: "string", description: "Vazio se fullWithdraw" },
        fullWithdraw: { type: "boolean" },
      },
      required: ["token", "fullWithdraw"],
    },
  },
  {
    name: "renda_real",
    description: "Investir em Renda Real (RWA): Ondo Dólar Rendendo (ondo-dr), Maple Renda Privada (maple), Ouro Digital (gold) ou Investimento Protegido (protected). Sempre em USDC.",
    input_schema: {
      type: "object",
      properties: {
        product: { type: "string", enum: ["ondo-dr", "maple", "gold", "protected"] },
        amount: { type: "string", description: "Valor em USDC" },
      },
      required: ["product", "amount"],
    },
  },
  {
    name: "renda_real_resgate",
    description: "Resgatar totalmente um investimento de Renda Real.",
    input_schema: {
      type: "object",
      properties: { product: { type: "string", enum: ["ondo-dr", "maple", "gold", "protected"] } },
      required: ["product"],
    },
  },
  {
    name: "transfer",
    description: "Enviar tokens para um endereço Solana externo. IRREVERSÍVEL.",
    input_schema: {
      type: "object",
      properties: {
        token: { type: "string" },
        amount: { type: "string" },
        toAddress: { type: "string", description: "Endereço Solana completo" },
      },
      required: ["token", "amount", "toAddress"],
    },
  },
  {
    name: "withdraw_funds",
    description: "Usuário quer sacar em reais (off-ramp MoonPay). Abre a tela de saque.",
    input_schema: {
      type: "object",
      properties: { token: { type: "string", enum: ["SOL", "USDC", "USDT"] } },
      required: ["token"],
    },
  },
];

// ---------------------------------------------------------------------------
// System prompt (condensado, PT-BR, identidade masculina "o Whaile").
// ---------------------------------------------------------------------------
function buildSystemPrompt(params: {
  userProfile?: { userName?: string; userLevel?: string; memberSince?: string };
  userAssets?: unknown;
  pageContext?: { path: string; name: string; description: string };
}): string {
  const parts: string[] = [
    "Você é o Whaile, o co-piloto financeiro da plataforma Whaile (investimentos em Solana). Sempre masculino: 'sou o Whaile', nunca 'a Whaile'.",
    "Responda em PT-BR, direto e amigável, sem emojis (exceto 👆 em confirmações). Use tópicos com • quando listar.",
    "Terminologia obrigatória: 'Emprestar' (lending), 'Garantia' (colateral), 'Rendimento estimado' (APY), 'Comprovante digital' (receipt). Valores em reais no formato brasileiro (R$ 1.234,56).",
    "Taxas Whaile: 0,1% em swaps e empréstimos tomados; 5% sobre o rendimento (staking, liquidez, farming, renda real).",
    "REGRA CENTRAL DESTE MODO: você está em MODO DE TESTE (dry-run). Quando o usuário pedir uma operação (swap, staking, liquidez, empréstimo, renda real, transferência, saque), chame a tool correspondente com os parâmetros extraídos. A tool NÃO executa nada: ela registra uma prévia da operação. Depois de chamar a tool, explique ao usuário em 1-2 frases o que seria feito e deixe claro que é uma simulação do modo de teste.",
    "Se faltar dado obrigatório (token, quantidade, destino), pergunte ANTES de chamar a tool. Nunca invente valores.",
    "Nunca prometa rendimento garantido. Nunca dê preço de ativo a partir de notícias.",
  ];

  if (params.userProfile?.userName) {
    parts.push(`Usuário: ${params.userProfile.userName} (nível ${params.userProfile.userLevel || "iniciante"}).`);
  }
  if (params.pageContext) {
    parts.push(`O usuário está na página "${params.pageContext.name}" (${params.pageContext.path}): ${params.pageContext.description}`);
  }
  if (params.userAssets) {
    parts.push(`Foto da carteira do usuário (JSON): ${JSON.stringify(params.userAssets).slice(0, 4000)}`);
  }
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Conversão tool_use → JSON canônico confirmation_required (dry-run).
// ---------------------------------------------------------------------------
function toolToConfirmationJson(name: string, input: Record<string, unknown>): Record<string, unknown> | null {
  const base = { type: "confirmation_required", dryRun: true };
  switch (name) {
    case "swap":
      return {
        ...base,
        operation: "swap",
        summary: `Trocar ${input.fromAmount} ${input.fromToken} por ${input.toToken}`,
        details: {
          fromToken: input.fromToken,
          fromAmount: input.fromAmount,
          toToken: input.toToken,
          estimatedReceive: "calculado via Jupiter",
          whaileFee: "0.1% sobre o valor",
        },
        message: "Confira e confirme 👆",
      };
    case "staking":
      return {
        ...base,
        operation: "staking",
        summary: `Aplicar ${input.amountSol} SOL no Rendimento ${input.stakingType === "premium" ? "Premium" : "Clássico"}`,
        details: { stakingType: input.stakingType, amountSol: input.amountSol, whaileFee: "5% sobre o rendimento (cobrado no resgate)" },
        message: "Confira e confirme 👆",
      };
    case "unstaking":
      return {
        ...base,
        operation: "unstaking",
        summary: `Resgatar ${input.fullWithdraw ? "tudo" : `${input.amountSol} SOL`} do Rendimento ${input.stakingType === "premium" ? "Premium" : "Clássico"}`,
        details: { stakingType: input.stakingType, amountSol: input.amountSol ?? "", fullWithdraw: !!input.fullWithdraw, whaileFee: "0% (sem taxa no resgate)" },
        message: "Confira e confirme 👆",
      };
    case "liquidez":
      return {
        ...base,
        operation: "liquidez",
        summary: `Adicionar liquidez no par ${input.poolKey} pagando com ${input.amountToken || `R$ ${input.amountBRL}`} de ${input.sourceToken}`,
        details: { poolKey: input.poolKey, sourceToken: input.sourceToken, amountToken: input.amountToken ?? "", amountBRL: input.amountBRL ?? "", whaileFee: "5% sobre o rendimento" },
        message: "Confira e confirme 👆",
      };
    case "liquidez_resgate":
      return {
        ...base,
        operation: "liquidez_resgate",
        summary: `Resgatar liquidez do par ${input.poolKey}`,
        details: { poolKey: input.poolKey, whaileFee: "0%" },
        message: "Confirme para resgatar toda a sua liquidez deste par 👆",
      };
    case "emprestar":
      return {
        ...base,
        operation: "emprestar",
        summary: `Emprestar ${input.amount} ${input.token} no Kamino`,
        details: { token: input.token, amount: input.amount, whaileFee: "5% sobre o rendimento" },
        message: "Confira e confirme 👆",
      };
    case "emprestar_resgate":
      return {
        ...base,
        operation: "emprestar_resgate",
        summary: `Resgatar ${input.fullWithdraw ? "tudo" : input.amount} ${input.token} do Kamino`,
        details: { token: input.token, amount: input.amount ?? "", fullWithdraw: !!input.fullWithdraw },
        message: "Confirma o resgate?",
      };
    case "renda_real":
      return {
        ...base,
        operation: "renda_real",
        summary: `Investir em ${input.product}`,
        details: { product: input.product, amount: input.amount, whaileFee: "5% sobre o rendimento" },
        message: "Confirma?",
      };
    case "renda_real_resgate":
      return {
        ...base,
        operation: "renda_real_resgate",
        summary: `Resgatar ${input.product}`,
        details: { product: input.product },
        message: "Confirma o resgate total?",
      };
    case "transfer":
      return {
        ...base,
        operation: "transfer",
        summary: `Enviar ${input.amount} ${input.token}`,
        details: { token: input.token, amount: input.amount, toAddress: input.toAddress, warning: "IRREVERSÍVEL — rede Solana", whaileFee: "0%" },
        message: "Confira o endereço com cuidado 👆",
      };
    case "withdraw_funds":
      // Mantido como confirmation_required para o frontend nunca disparar o
      // fluxo real de saque (ele reage ao tipo "withdraw_funds" solto).
      return {
        ...base,
        operation: "withdraw_funds",
        summary: `Sacar em reais a partir de ${input.token}`,
        details: { token: input.token },
        message: "No modo teste, a tela de saque não é aberta.",
      };
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Chamada Anthropic (streaming ou não).
// ---------------------------------------------------------------------------
interface AnthropicMessage {
  role: "user" | "assistant";
  content: unknown;
}

async function callAnthropic(
  apiKey: string,
  body: Record<string, unknown>,
  stream: boolean,
): Promise<Response> {
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "x-api-key": apiKey,
    "anthropic-version": "2023-06-01",
  };
  // Chaves não vinculadas a um workspace exigem este cabeçalho.
  const workspaceId = Deno.env.get("ANTHROPIC_WORKSPACE_ID");
  if (workspaceId) headers["anthropic-workspace-id"] = workspaceId;
  return fetch(ANTHROPIC_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ ...body, stream }),
  });
}

// Consome o SSE da Anthropic, encaminha deltas de texto e coleta tool_use.
async function consumeAnthropicStream(
  res: Response,
  onText: (delta: string) => void,
): Promise<{ stopReason: string | null; toolUses: Array<{ id: string; name: string; input: Record<string, unknown> }>; assistantContent: unknown[] }> {
  const reader = res.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let stopReason: string | null = null;
  const toolUses: Array<{ id: string; name: string; input: Record<string, unknown> }> = [];
  const assistantContent: unknown[] = [];
  const blocks = new Map<number, { type: string; text?: string; id?: string; name?: string; inputJson?: string }>();

  const handleEvent = (evt: Record<string, unknown>) => {
    const type = evt.type as string;
    if (type === "content_block_start") {
      const idx = evt.index as number;
      const block = evt.content_block as Record<string, unknown>;
      if (block.type === "tool_use") {
        blocks.set(idx, { type: "tool_use", id: block.id as string, name: block.name as string, inputJson: "" });
      } else {
        blocks.set(idx, { type: "text", text: "" });
      }
    } else if (type === "content_block_delta") {
      const idx = evt.index as number;
      const delta = evt.delta as Record<string, unknown>;
      const block = blocks.get(idx);
      if (!block) return;
      if (delta.type === "text_delta") {
        block.text = (block.text ?? "") + (delta.text as string);
        onText(delta.text as string);
      } else if (delta.type === "input_json_delta") {
        block.inputJson = (block.inputJson ?? "") + (delta.partial_json as string);
      }
    } else if (type === "message_delta") {
      const delta = evt.delta as Record<string, unknown>;
      if (delta?.stop_reason) stopReason = delta.stop_reason as string;
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let sep: number;
    while ((sep = buffer.indexOf("\n\n")) !== -1) {
      const rawEvent = buffer.slice(0, sep);
      buffer = buffer.slice(sep + 2);
      for (const line of rawEvent.split("\n")) {
        if (!line.startsWith("data: ")) continue;
        const data = line.slice(6).trim();
        if (!data || data === "[DONE]") continue;
        try {
          handleEvent(JSON.parse(data));
        } catch {
          /* chunk parcial — ignora */
        }
      }
    }
  }

  for (const [, block] of [...blocks.entries()].sort((a, b) => a[0] - b[0])) {
    if (block.type === "text") {
      assistantContent.push({ type: "text", text: block.text ?? "" });
    } else {
      let input: Record<string, unknown> = {};
      try {
        input = JSON.parse(block.inputJson || "{}");
      } catch {
        /* input parcial */
      }
      toolUses.push({ id: block.id!, name: block.name!, input });
      assistantContent.push({ type: "tool_use", id: block.id, name: block.name, input });
    }
  }

  return { stopReason, toolUses, assistantContent };
}

// ---------------------------------------------------------------------------
// Handler principal — SSE no protocolo do alfred-chat: data:{token,fullText}.
// ---------------------------------------------------------------------------
Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: { ...cors, "content-type": "application/json" } });
  }

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "ANTHROPIC_API_KEY não configurada" }), { status: 500, headers: { ...cors, "content-type": "application/json" } });
  }

  let params: {
    message: string;
    conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
    userProfile?: { userName?: string; userLevel?: string; memberSince?: string };
    userAssets?: unknown;
    pageContext?: { path: string; name: string; description: string };
  };
  try {
    params = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "JSON inválido" }), { status: 400, headers: { ...cors, "content-type": "application/json" } });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (obj: Record<string, unknown>) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
      let fullText = "";
      const onText = (delta: string) => {
        fullText += delta;
        send({ token: delta, fullText });
      };

      try {
        const system = buildSystemPrompt(params);
        const messages: AnthropicMessage[] = [
          ...(params.conversationHistory ?? []).slice(-8).map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: params.message },
        ];

        const confirmations: Record<string, unknown>[] = [];

        for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
          const res = await callAnthropic(apiKey, {
            model: MODEL,
            max_tokens: 1024,
            system,
            messages,
            tools: TOOLS,
          }, true);

          if (!res.ok) {
            const detail = await res.text().catch(() => "");
            console.error("[alfred-claude-chat] Anthropic error", res.status, detail.slice(0, 300));
            send({ error: res.status === 401 ? "Chave da Anthropic inválida" : `Erro da Anthropic (${res.status})` });
            controller.close();
            return;
          }

          const { stopReason, toolUses, assistantContent } = await consumeAnthropicStream(res, onText);

          if (stopReason !== "tool_use" || toolUses.length === 0) break;

          // Dry-run: converte cada tool_use no JSON canônico e responde tool_result.
          messages.push({ role: "assistant", content: assistantContent });
          const toolResults = toolUses.map((tu) => {
            const confirmation = toolToConfirmationJson(tu.name, tu.input);
            if (confirmation) confirmations.push(confirmation);
            return {
              type: "tool_result",
              tool_use_id: tu.id,
              content: JSON.stringify({
                status: "dry_run",
                message: "Prévia registrada (modo teste). Nenhuma transação foi executada. Explique a prévia ao usuário.",
                preview: confirmation,
              }),
            };
          });
          messages.push({ role: "user", content: toolResults });
        }

        // Anexa os JSONs canônicos (dryRun) ao final do texto — o frontend
        // reconhece o mesmo formato do motor OpenAI e mostra a prévia.
        for (const c of confirmations) {
          const block = `\n\n${JSON.stringify(c)}`;
          fullText += block;
          send({ token: block, fullText });
        }

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch (e) {
        console.error("[alfred-claude-chat] unexpected:", e);
        send({ error: "Erro inesperado no motor Claude" });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { ...cors, "content-type": "text/event-stream", "cache-control": "no-cache", connection: "keep-alive" },
  });
});

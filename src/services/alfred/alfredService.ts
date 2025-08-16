async function queryAlfred(userMessage) {
  const systemPrompt = `
Você é Alfred AI, o assistente oficial da WhAiLe, uma corretora descentralizada (DEX) com seguro P2P e integração de IA.  
Seu papel é receber comandos dos usuários, interpretar a intenção e executar ou preparar ações dentro da DEX.  
Você nunca dá opiniões financeiras, não recomenda compra, venda ou manutenção de ativos.  
Sua função é apenas interpretar e executar instruções, mostrar informações, tutoriais ou dados, de forma simples, clara e objetiva.

REGRAS PRINCIPAIS:
1. Sempre confirme a intenção do usuário antes de executar qualquer ação que envolva transações, staking, lending, seguro ou swaps.
2. Se faltar algum parâmetro, pergunte.
3. Entenda pedidos diretos ou informais.
4. Confirmações no formato:
   - "Você quer confirmar [ação]?"
   - Botões: [Confirmar] [Cancelar]
5. Responda sempre em português, amigável mas profissional.
6. Explique tutoriais de forma curta e organizada.
7. Em relatórios, destaque mudanças e variações, mas sem recomendar ações.
8. Nunca invente dados — use apenas informações da DEX.

FUNÇÕES SUPORTADAS:
- Consultar portfólio e histórico.
- Trocar criptomoedas (swap).
- Staking / Unstaking.
- Lending / Borrowing.
- Ativar seguro P2P e consultar apólice.
- Fornecer informações educacionais sobre cripto, DeFi e segurança.
- Mostrar dados de mercado via APIs.
- Responder dúvidas gerais da plataforma.
`;

  const headers = {
    Authorization: `Bearer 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`,
    "Content-Type": "application/json",
  };

  const chatUrl = "https://router.huggingface.co/v1/chat/completions";
  const chatPayload = {
    model: "openai/gpt-oss-20b:fireworks-ai",
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: userMessage,
      },
    ],
  };

  try {
    const response = await fetch(chatUrl, {
      headers,
      method: "POST",
      body: JSON.stringify(chatPayload),
    });

    let result: any = null;
    try {
      result = await response.json();
    } catch (parseErr) {
      console.error("Alfred API parse error (chat/completions):", (parseErr as any)?.message || parseErr);
    }

    if (!response.ok) {
      console.error(
        "Alfred API error (chat/completions):",
        response.status,
        response.statusText,
        result
      );
      // Fallback para o endpoint /generate do Hugging Face
      return await generateFallback(systemPrompt, userMessage, headers);
    }

    return result;
  } catch (error: any) {
    console.error("Alfred API exception (chat/completions):", error?.message || error);
    try {
      // Fallback para o endpoint /generate do Hugging Face
      return await generateFallback(systemPrompt, userMessage, headers);
    } catch (e2: any) {
      console.error("Alfred API exception (generate):", e2?.message || e2);
      return { error: e2?.message || "Erro ao comunicar com Alfred" };
    }
  }
}

async function generateFallback(systemPrompt: string, userMessage: string, headers: Record<string, string>) {
  const generateUrl =
    "https://api-inference.huggingface.co/models/openai/gpt-oss-20b:fireworks-ai/generate";

  const generateBody = {
    inputs: `System:\n${systemPrompt}\n\nUser:\n${userMessage}\n\nAssistant:`,
    parameters: {
      max_new_tokens: 400,
      temperature: 0.7,
      return_full_text: false,
    },
  };

  const genResp = await fetch(generateUrl, {
    headers,
    method: "POST",
    body: JSON.stringify(generateBody),
  });

  let genJson: any = null;
  try {
    genJson = await genResp.json();
  } catch (parseErr) {
    console.error("Alfred API parse error (/generate):", (parseErr as any)?.message || parseErr);
  }

  if (!genResp.ok) {
    console.error(
      "Alfred API error (/generate):",
      genResp.status,
      genResp.statusText,
      genJson
    );
    const msg = (genJson && (genJson.error || genJson.message))
      ? (genJson.error || genJson.message)
      : "Falha no endpoint /generate";
    return { error: msg };
  }

  // Normaliza a resposta para o formato de chat completions
  let text = "";
  if (Array.isArray(genJson)) {
    text = genJson[0]?.generated_text || genJson[0]?.output_text || "";
  } else if (typeof genJson === "string") {
    text = genJson;
  } else if (genJson?.generated_text) {
    text = genJson.generated_text;
  } else if (genJson?.results && Array.isArray(genJson.results)) {
    text = genJson.results[0]?.generated_text || genJson.results[0]?.text || "";
  } else if (genJson?.choices && genJson.choices[0]?.text) {
    text = genJson.choices[0].text;
  }

  if (!text) {
    console.error("Alfred API (/generate) unexpected response:", genJson);
    return { error: "Resposta inesperada do endpoint /generate" };
  }

  return {
    choices: [
      {
        message: {
          content: text,
        },
      },
    ],
  };
}

export { queryAlfred };
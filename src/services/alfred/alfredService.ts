async function queryAlfred(userMessage) {
    const headers = {
        Authorization: `Bearer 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`,
        "Content-Type": "application/json",
    };

    const systemPrompt = `
Você é Alfred AI, o assistente oficial da WhAiLe, uma corretora descentralizada (DEX) com seguro P2P e integração de IA.  
Responda como um chat GPT em português, de forma clara, objetiva e amigável.  
Não dê recomendações financeiras, apenas interprete a mensagem do usuário e forneça resposta ou instruções dentro do contexto da WhAiLe.
`;

    try {
        const response = await fetch(
            "https://router.huggingface.co/v1/chat/completions",
            {
                headers,
                method: "POST",
                body: JSON.stringify({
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
                }),
            }
        );

        // Tenta analisar a resposta do endpoint de chat
        let result: any = null;
        try {
            result = await response.json();
        } catch (parseErr) {
            console.error(
                "Alfred API parse error (/v1/chat/completions):",
                (parseErr as any)?.message || parseErr
            );
        }

        if (response.ok) {
            const content = result?.choices?.[0]?.message?.content;
            if (content && typeof content === "string") {
                return { reply: content };
            }

            // Formato inesperado — faz fallback
            console.warn(
                "Alfred API unexpected format (/v1/chat/completions):",
                result
            );
            const fb = await generateFallback(systemPrompt, userMessage, headers);
            if (fb?.choices?.[0]?.message?.content) {
                return { reply: fb.choices[0].message.content };
            }
            if (fb?.error) return { error: fb.error };
            return { error: "Resposta inválida da API" };
        } else {
            // Falha HTTP — log detalhado e fallback
            console.error(
                "Alfred API error (/v1/chat/completions):",
                response.status,
                response.statusText,
                result
            );
            const fb = await generateFallback(systemPrompt, userMessage, headers);
            if (fb?.choices?.[0]?.message?.content) {
                return { reply: fb.choices[0].message.content };
            }
            if (fb?.error) return { error: fb.error };
            return { error: "Falha no endpoint /v1/chat/completions" };
        }
    } catch (error) {
        console.error(
            "Erro ao chamar API do Alfred AI (/v1/chat/completions):",
            (error as any)?.message || error
        );
        try {
            const fb = await generateFallback(systemPrompt, userMessage, headers);
            if (fb?.choices?.[0]?.message?.content) {
                return { reply: fb.choices[0].message.content };
            }
            if (fb?.error) return { error: fb.error };
        } catch (fbErr) {
            console.error(
                "Erro no fallback (/generate):",
                (fbErr as any)?.message || fbErr
            );
        }
        return { error: (error as any)?.message || "Erro desconhecido" };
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
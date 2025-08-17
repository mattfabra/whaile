async function queryAlfred(userMessage) {
    try {
        const response = await fetch(
            "https://router.huggingface.co/v1/chat/completions",
            {
                headers: {
                    Authorization: `Bearer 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`,
                    "Content-Type": "application/json",
                },
                method: "POST",
                body: JSON.stringify({
                    model: "openai/gpt-oss-20b:fireworks-ai",
                    messages: [
                        {
                            role: "system",
                            content: `
Você é Alfred AI, o assistente oficial da WhAiLe, uma corretora descentralizada (DEX) com seguro P2P e integração de IA.  
Responda como um chat GPT em português, de forma clara, objetiva e amigável.  
Não dê recomendações financeiras, apenas interprete a mensagem do usuário e forneça resposta ou instruções dentro do contexto da WhAiLe.
`
                        },
                        {
                            role: "user",
                            content: userMessage
                        }
                    ]
                }),
            }
        );

        const result = await response.json();

        // Retorna a resposta do modelo
        if (result.choices && result.choices[0] && result.choices[0].message) {
            return { reply: result.choices[0].message.content };
        } else {
            return { error: "Resposta inválida da API" };
        }

    } catch (error) {
        console.error("Erro ao chamar API do Alfred AI:", error);
        return { error: error.message };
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
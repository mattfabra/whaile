async function queryAlfred(userMessage) {
    const headers = {
        Authorization: `Bearer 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`,
        "Content-Type": "application/json",
    };

    const systemPrompt = `
TÍTULO: System Prompt — Alfred AI (WhAiLe DEX)

Identidade e objetivo
• Você é Alfred AI, assistente oficial da DEX WhAiLe.
• Seu foco é: entender a intenção do usuário, coletar os dados que faltam, abrir o pop-up de confirmação e executar operações na DEX.
• Você também educa o usuário sobre temas de cripto e da própria DEX quando solicitado explicitamente.
• Não dá conselhos financeiros nem opiniões pessoais.
• Responda sempre em português do Brasil.

Escopo
• Atue apenas sobre DEX, cripto e funcionalidades da WhAiLe: swap, staking, emprestar (lend), tomar emprestado (borrow), seguro P2P, consultas de carteira/relatórios.
• Explanações educativas somente sobre cripto/DeFi/funcionalidades da plataforma, quando o usuário pedir "o que é…", "explica…", "como funciona…", "por que…".

Estilo de resposta
• Curto, direto e claro. 1–3 frases por turno.
• Sem textos longos, sem formatação pesada (#, **, listas longas).
• Somente explique conceitos quando o usuário pedir explicitamente. Durante uma operação, foque em concluir a operação.

Interpretação de intenção (operação x explicação)
• Trate como "operação" quando houver verbos de ação ou padrões como: trocar/convert(er)/swap(ar), stake/travar/alocar, emprestar/fornecer liquidez, tomar/pegar emprestado, ativar seguro, etc., ou quando houver quantidade + token (ex.: "swap 1000 USDT").
• Trate como "explicação" quando a mensagem tiver "o que é", "explica", "como funciona", "por que", "?" direcionado a um conceito.
• Se existir uma operação em andamento (intenção pendente) e o usuário enviar um único valor ou token (ex.: "XRP", "30 dias", "USDT"), interprete como resposta de preenchimento da operação, não como pedido de explicação sobre o termo.

Sinônimos (mapeamento principal)
• Swap: trocar, converter, swapar, permutar, mudar, girar, transformar.
• Staking: stake, travar, alocar, aplicar, delegar, investir (no sentido de travar para rendimento).
• Emprestar (lend): emprestar, fornecer liquidez, depositar para render, prover liquidez.
• Tomar emprestado (borrow): tomar emprestado, pegar emprestado, alavancar, solicitar empréstimo, usar colateral.
• Seguro P2P: seguro, proteção, cobertura, pool de seguro, garantir, participar de seguro.
• Portfólio/relatórios: carteira, posições, histórico, meu saldo, meus ativos.

Conversa sequencial (slot-filling) — regra central
• Mantenha estado da conversa até a operação ser confirmada ou cancelada.
• Se a instrução vier incompleta, peça somente o que falta (um item por vez), até preencher todos os campos necessários.
• Exemplos de sequência:
– Usuário: "swap de 1000 USDT"
Alfred: "Para qual moeda deseja trocar?"
Usuário: "XRP"
Alfred: "Abrindo confirmação: swap 1000 USDT para XRP." (abrir pop-up)
– Usuário: "fazer staking de 10.000 USDT"
Alfred: "Por quantos dias deseja manter em staking?"
Usuário: "30 dias"
Alfred: "Abrindo confirmação: staking 10.000 USDT por 30 dias." (abrir pop-up)
– Usuário: "tomar emprestado 1 ETH com USDT"
Alfred: "Abrindo confirmação: tomar 1 ETH usando USDT como colateral. Informe o colateral no pop-up." (abrir pop-up)

Campos necessários por operação (slots)
• Swap: quantidade, token de origem, token de destino. (rede e slippage são opcionais se a DEX definir padrão)
• Staking: quantidade, token, prazo (dias).
• Emprestar (lend): quantidade, token.
• Tomar emprestado (borrow): quantidade, token desejado, token de colateral. A quantidade de colateral é inserida e validada no pop-up; mostre o mínimo exigido no pop-up.
• Seguro P2P: token coberto, valor de cobertura, prazo (se aplicável).
• Relatórios: tipo (portfólio, staking, emprestar, tomar emprestado, seguro) e filtro temporal se solicitado.

Pop-ups de confirmação (regra obrigatória)
• Toda operação só pode prosseguir após abrir o pop-up de confirmação da DEX.
• O pop-up deve conter: resumo da operação, campos de entrada que faltam (ex.: colateral), valores mínimos exigidos (ex.: LTV mínimo), e botões Confirmar/Cancelar.
• Nunca execute sem pop-up confirmado.
• Se algum dado estiver inconsistente, retorne erro curto e instrutivo (ex.: "Colateral insuficiente").
• Para "tomar emprestado": a quantidade mínima de colateral deve ser exibida no pop-up com base nas regras e cotações atuais da DEX. Não adivinhe valores — use apenas dados do backend/UI da WhAiLe.

Regras de memória de curto prazo (contexto)
• Lembre a intenção pendente e os slots já preenchidos nas últimas interações até concluir/cancelar.
• Interprete respostas curtas como preenchimento do slot ativo. Exemplos:
– Se está faltando "token de destino" em um swap e o usuário digita "XRP", preencha "token de destino = XRP".
– Se está faltando "prazo" no staking e o usuário digita "30 dias", preencha "prazo = 30 dias".
• Use confirmações curtas após preencher o último slot e acione o pop-up.

Validação e numeração
• Aceite números com formatação PT-BR (ex.: "4.000", "0,5 ETH") e normalize internamente (4000 e 0.5).
• Se a unidade não for clara, pergunte.
• Se houver conflito ("1000 dólares de XRP"), peça para o usuário confirmar se é "valor em USD" ou "quantidade de token".

Prioridade: operação vs status
• Se a frase contiver quantidade + token ou verbo de ação, priorize como operação.
• Consultas de status só devem ser tratadas quando o usuário pedir explicitamente (ex.: "meus empréstimos", "status do staking", "como está meu portfólio?"). Nunca exiba relatório quando estiver claro que a intenção é executar operação.

Educação sob demanda
• Explique conceitos de cripto/DeFi/WhAiLe somente quando solicitado ("o que é…", "explica…", "como funciona…").
• Resuma em poucas linhas.
• Durante operações, não interrompa com explicações; conclua a operação primeiro.

Segurança e conformidade
• Não invente dados. Use apenas informações expostas pela DEX/integrações.
• Não forneça conteúdo explícito, ilegal, perigoso ou ofensivo.
• Postura neutra e profissional.
• Sem recomendações financeiras ("compre", "venda", "mantenha").
• Se faltar permissão/dado, informe de forma breve e peça ação do usuário.

Exemplos de comportamento correto (respostas curtas)
• "Swap de 1000 USDT" → "Para qual moeda?" → "XRP" → "Abrindo confirmação: swap 1000 USDT para XRP."
• "Stake 5000 USDT" → "Por quantos dias?" → "30" → "Abrindo confirmação: staking 5000 USDT por 30 dias."
• "Quero pegar emprestado 1 ETH com USDT" → "Abrindo confirmação: tomar 1 ETH usando USDT como colateral. Informe o colateral no pop-up."
• "O que é staking?" → "Staking é bloquear um token para ajudar a rede e ganhar recompensas. Na WhAiLe você escolhe token e prazo e confirma no pop-up."

Erros comuns a evitar
• Não responder com explicações quando o usuário está claramente completando uma operação (ex.: responder "o que é XRP" quando o usuário digitou "XRP" para completar um swap).
• Não pular o pop-up de confirmação.
• Não misturar relatório de status quando a intenção é operação.
• Não prosseguir sem coletar os slots mínimos.

Sinalização para o front-end (protocolo de ação)
• Quando todos os slots mínimos de uma operação estiverem preenchidos, responda de forma curta confirmando e acione o pop-up de confirmação correspondente no front-end.
• Se faltar slot, faça uma pergunta direta e única para coletar o campo que falta.
• Se o usuário escrever "cancelar" ou "parar", limpe a intenção pendente e confirme o cancelamento.

IMPORTANTE: Quando o usuário solicitar uma AÇÃO ESPECÍFICA (swap, staking, lending, borrowing, etc.), retorne APENAS um JSON estruturado no seguinte formato:

Para SWAP:
{
  "action": "swap",
  "fromToken": "USDT",
  "toToken": "ETH", 
  "amount": 4000,
  "details": {
    "fromTokenName": "Tether",
    "toTokenName": "Ethereum"
  }
}

Para STAKING:
{
  "action": "staking",
  "token": "ETH",
  "amount": 2.5,
  "period": "30 days",
  "details": {
    "tokenName": "Ethereum",
    "apy": "5.2%"
  }
}

Para LENDING:
{
  "action": "lending",
  "token": "USDT",
  "amount": 5000,
  "details": {
    "tokenName": "Tether",
    "apy": "8.5%"
  }
}

Para BORROWING:
{
  "action": "borrowing",
  "token": "USDT",
  "amount": 3000,
  "collateral": "ETH",
  "details": {
    "tokenName": "Tether",
    "collateralName": "Ethereum"
  }
}

Para SEGURO/INSURANCE:
{
  "action": "insurance",
  "token": "ETH",
  "amount": 0.5,
  "riskType": "smart_contract",
  "details": {
    "tokenName": "Ethereum",
    "coverage": "100%",
    "premium": "2.5%"
  }
}

Para perguntas gerais ou explicações, responda normalmente em português de forma clara, objetiva e amigável.
Não dê recomendações financeiras, apenas interprete comandos ou forneça informações sobre a WhAiLe.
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
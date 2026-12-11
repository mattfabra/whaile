/**
 * Mensagem de boas-vindas curta após conectar o WhatsApp.
 */
export function buildAlfredWelcomeMessage(displayName?: string | null): string {
  const name = (displayName || "").trim().split(" ")[0];
  const greeting = name ? `Olá, ${name}!` : "Olá!";

  return [
    `${greeting} Aqui é a Whaile, seu agente financeiro no WhatsApp.`,
    "",
    "Por aqui você acompanha sua carteira, recebe notícias e faz investimentos.",
    "",
    "Me pergunte qualquer coisa.",
  ].join("\n");
}

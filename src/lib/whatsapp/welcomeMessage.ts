/**
 * Mensagem de boas-vindas do Alfred enviada logo após o usuário conectar o WhatsApp.
 * Usada tanto no onboarding quanto nas Configurações.
 */
export function buildAlfredWelcomeMessage(displayName?: string | null): string {
  const name = (displayName || "").trim().split(" ")[0];
  const greeting = name ? `Olá, ${name}!` : "Olá!";

  return [
    `${greeting} Aqui é o Alfred, seu concierge de investimentos da Whaile.`,
    "",
    "Seu WhatsApp está conectado. A partir de agora você pode falar comigo por aqui, por texto ou áudio.",
    "",
    "Algumas coisas que posso fazer:",
    "- Mostrar seu portfólio e o rendimento das suas posições",
    "- Investir, resgatar ou trocar tokens",
    "- Trazer notícias e preços atualizados do mercado",
    "- Avisar quando um ativo atingir o preço que você quiser",
    "",
    "Quando uma operação precisar da sua assinatura, eu envio um link seguro para você confirmar.",
    "",
    "Pode começar perguntando: quanto eu tenho investido?",
  ].join("\n");
}

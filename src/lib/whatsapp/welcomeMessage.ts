/**
 * Mensagem de boas-vindas do Whaile enviada logo após o usuário conectar o WhatsApp.
 * Usada tanto no onboarding quanto nas Configurações.
 */
export function buildAlfredWelcomeMessage(displayName?: string | null): string {
  const name = (displayName || "").trim().split(" ")[0];
  const greeting = name ? `Olá, ${name}!` : "Olá!";

  return [
    `${greeting} Aqui é o Whaile, seu co-piloto financeiro.`,
    "",
    "Seu WhatsApp está conectado. Por aqui, por texto ou áudio, você consegue fazer tudo o que faria no site:",
    "",
    "• *Acompanhar*: saldo da carteira, portfólio completo e rendimento de cada posição",
    "• Cotações em tempo real (BTC, ETH, SOL, dólar e mais)",
    "• Notícias do mercado com resumo do que importa",
    "",
    "• *Investir e operar*: trocar tokens (swap) e comprar ações tokenizadas",
    "• Fazer staking, adicionar ou resgatar liquidez",
    "• Investir em Renda Real: Dólar Rendendo e Ouro Digital",
    "• Emprestar cripto e acompanhar os rendimentos",
    "",
    "• *Automatizar*: alertas de preço quando um ativo bater o valor que você definir",
    "• Alertas de movimentos bruscos nas principais criptos",
    "• Aviso se sua posição de liquidez sair da faixa de rendimento",
    "• Aportes recorrentes: invisto todo mês (ou toda semana) com sua confirmação",
    "• Morning call: resumo do mercado toda manhã",
    "",
    "• *Movimentar dinheiro*: adicionar fundos com Pix ou cartão",
    "• Receber cripto: peça seu endereço ou QR code",
    "• Sacar em reais",
    "",
    "Quando uma operação precisar da sua assinatura, eu envio um link seguro para você confirmar na Whaile. Nada é executado sem você.",
    "",
    "De vez em quando mando um resumo factual da carteira e do mercado por aqui. Se não quiser esses avisos, responda *parar*.",
    "",
    "E se algo não fizer sentido, pergunte: 'o que é liquidez?' que eu explico rapidinho.",
    "",
    "Pode começar perguntando: quanto eu tenho investido?",
  ].join("\n");
}

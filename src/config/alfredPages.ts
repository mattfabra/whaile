/**
 * Mapa de rotas da Whaile -> contexto legível para o Whaile.
 * Usado para o Whaile saber em que página o usuário está e responder melhor.
 */
export interface AlfredPageContext {
  path: string;
  name: string;
  description: string;
}

interface PageDef {
  match: RegExp;
  name: string;
  description: string;
}

const PAGES: PageDef[] = [
  {
    match: /^\/$/,
    name: "Home",
    description:
      "Tela inicial: saudação, chat do Whaile, Portfólio Pessoal, distribuição de ativos e atalhos para os produtos.",
  },
  {
    match: /^\/wallet$/,
    name: "Minha Carteira",
    description:
      "Carteira do usuário: saldo em SOL, lista de tokens com o papel de cada um na Whaile, endereço e adicionar fundos.",
  },
  {
    match: /^\/earn$/,
    name: "Earn (Investir)",
    description:
      "Hub de investimentos com abas: Staking, Liquidez, Renda Real (RWA) e Minhas Posições (rendimentos acumulados).",
  },
  {
    match: /^\/lending/,
    name: "Emprestar",
    description:
      "Emprestar cripto e ver posições de empréstimo. A aba de pegar emprestado está como 'Disponível em breve'.",
  },
  {
    match: /^\/comprar-tokens/,
    name: "Comprar Tokens",
    description:
      "Compra e troca de tokens e ações tokenizadas (xStocks) via Jupiter, com cotação em reais.",
  },
  {
    match: /^\/buy\//,
    name: "Comprar Cripto",
    description: "Fluxo de compra de uma cripto específica.",
  },
  {
    match: /^\/crypto\//,
    name: "Detalhes do Ativo",
    description: "Detalhes, gráfico e histórico de preço de um ativo específico.",
  },
  {
    match: /^\/deposit$/,
    name: "Depositar",
    description: "Adicionar fundos na carteira (onramp / depósito).",
  },
  {
    match: /^\/settings$/,
    name: "Configurações",
    description:
      "Perfil, avatar, tema, notificações, WhatsApp e preferências de segurança.",
  },
  {
    match: /^\/education$/,
    name: "Aprender",
    description: "Conteúdos educativos sobre cripto, DeFi e investimentos.",
  },
  {
    match: /^\/rewards$/,
    name: "Recompensas",
    description: "Central de recompensas e benefícios do usuário.",
  },
  {
    match: /^\/community$/,
    name: "Comunidade",
    description: "Área de comunidade da Whaile.",
  },
  {
    match: /^\/auth$/,
    name: "Entrar / Criar conta",
    description: "Tela de autenticação.",
  },
  {
    match: /^\/confirm$/,
    name: "Confirmar Operação",
    description: "Confirmação de uma operação iniciada pelo WhatsApp.",
  },
];

export function getAlfredPageContext(pathname: string): AlfredPageContext {
  const clean = (pathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  const found = PAGES.find((p) => p.match.test(clean));
  return {
    path: clean,
    name: found?.name || "Whaile",
    description:
      found?.description || "Página da plataforma Whaile.",
  };
}

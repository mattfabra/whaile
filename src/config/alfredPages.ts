/**
 * Mapa de rotas da Whaile -> contexto legível para o Whaile.
 * Usado para o Whaile saber em que página o usuário está e responder melhor.
 */
import { uiT, type MessageKey } from "@/lib/i18n/messages";

export interface AlfredPageContext {
  path: string;
  name: string;
  description: string;
}

interface PageDef {
  match: RegExp;
  nameKey: MessageKey;
  descKey: MessageKey;
}

const PAGES: PageDef[] = [
  { match: /^\/$/, nameKey: "alfredPage.home.name", descKey: "alfredPage.home.desc" },
  { match: /^\/wallet$/, nameKey: "alfredPage.wallet.name", descKey: "alfredPage.wallet.desc" },
  { match: /^\/earn$/, nameKey: "alfredPage.earn.name", descKey: "alfredPage.earn.desc" },
  { match: /^\/lending/, nameKey: "alfredPage.lending.name", descKey: "alfredPage.lending.desc" },
  { match: /^\/comprar-tokens/, nameKey: "alfredPage.buyTokens.name", descKey: "alfredPage.buyTokens.desc" },
  { match: /^\/buy\//, nameKey: "alfredPage.buyCrypto.name", descKey: "alfredPage.buyCrypto.desc" },
  { match: /^\/crypto\//, nameKey: "alfredPage.cryptoDetail.name", descKey: "alfredPage.cryptoDetail.desc" },
  { match: /^\/deposit$/, nameKey: "alfredPage.deposit.name", descKey: "alfredPage.deposit.desc" },
  { match: /^\/settings$/, nameKey: "alfredPage.settings.name", descKey: "alfredPage.settings.desc" },
  { match: /^\/education$/, nameKey: "alfredPage.education.name", descKey: "alfredPage.education.desc" },
  { match: /^\/auth$/, nameKey: "alfredPage.auth.name", descKey: "alfredPage.auth.desc" },
  { match: /^\/confirm$/, nameKey: "alfredPage.confirm.name", descKey: "alfredPage.confirm.desc" },
];

export function getAlfredPageContext(pathname: string): AlfredPageContext {
  const clean = (pathname || "/").split("?")[0].replace(/\/+$/, "") || "/";
  const found = PAGES.find((p) => p.match.test(clean));
  return {
    path: clean,
    name: found ? uiT(found.nameKey) : uiT("alfredPage.fallback.name"),
    description: found ? uiT(found.descKey) : uiT("alfredPage.fallback.desc"),
  };
}

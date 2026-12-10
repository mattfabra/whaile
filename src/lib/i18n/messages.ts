import type { AppLocale } from "./locale";

/** Core product strings — expand as surfaces adopt `t()`. */
const MESSAGES = {
  pt: {
    "lang.pt": "Português",
    "lang.en": "English",
    "lang.chooseTitle": "Idioma do Whaile",
    "lang.chooseSubtitle": "Chat, app e WhatsApp usam o idioma que você escolher.",
    "onboarding.createTitle": "Crie sua conta whaile",
    "onboarding.createSubtitle":
      "Sua carteira whaile é criada automaticamente com email ou Google. Rápido e gratuito.",
    "onboarding.termsLabel":
      "Li e aceito os Termos de Uso e a Política de Privacidade da whaile. Entendo que a whaile não é banco nem corretora e que investir em cripto envolve risco de perda.",
    "onboarding.termsLink": "Termos de Uso",
    "onboarding.privacyLink": "Política de Privacidade",
    "onboarding.waConsentTitle": "Autorizo a whaile a me enviar mensagens no WhatsApp",
    "onboarding.waConsentBody":
      "com avisos da carteira, resumos e informações educativas. Isso não é recomendação de investimento. Posso cancelar a qualquer momento respondendo parar.",
    "onboarding.createEmail": "Criar com Email",
    "onboarding.walletAuto": "Sua carteira é criada automaticamente",
    "onboarding.needTerms": "Você precisa aceitar os Termos de Uso e a Política de Privacidade para continuar",
    "onboarding.needLanguage": "Escolha o idioma do Whaile para continuar",
    "onboarding.welcome": "Bem-vindo à Whaile!",
    "chat.placeholder": "Pergunte ao Whaile…",
    "chat.thinking": "Pensando…",
    "settings.language": "Idioma",
    "settings.languageHint": "Vale para o app, o chat e o WhatsApp.",
  },
  en: {
    "lang.pt": "Português",
    "lang.en": "English",
    "lang.chooseTitle": "Whaile language",
    "lang.chooseSubtitle": "Chat, app, and WhatsApp use the language you pick.",
    "onboarding.createTitle": "Create your Whaile account",
    "onboarding.createSubtitle":
      "Your Whaile wallet is created automatically with email or Google. Fast and free.",
    "onboarding.termsLabel":
      "I have read and accept Whaile’s Terms of Use and Privacy Policy. I understand Whaile is not a bank or brokerage and that crypto investing involves risk of loss.",
    "onboarding.termsLink": "Terms of Use",
    "onboarding.privacyLink": "Privacy Policy",
    "onboarding.waConsentTitle": "I authorize Whaile to message me on WhatsApp",
    "onboarding.waConsentBody":
      "with portfolio alerts, summaries, and educational info. This is not investment advice. I can cancel anytime by replying stop.",
    "onboarding.createEmail": "Create with Email",
    "onboarding.walletAuto": "Your wallet is created automatically",
    "onboarding.needTerms": "You must accept the Terms of Use and Privacy Policy to continue",
    "onboarding.needLanguage": "Pick a Whaile language to continue",
    "onboarding.welcome": "Welcome to Whaile!",
    "chat.placeholder": "Ask Whaile…",
    "chat.thinking": "Thinking…",
    "settings.language": "Language",
    "settings.languageHint": "Applies to the app, chat, and WhatsApp.",
  },
} as const;

export type MessageKey = keyof (typeof MESSAGES)["pt"];

export function translate(locale: AppLocale, key: MessageKey): string {
  return MESSAGES[locale][key] || MESSAGES.pt[key] || key;
}

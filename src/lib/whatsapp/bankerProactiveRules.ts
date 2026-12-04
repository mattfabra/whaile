/** Regras puras do private banker (espelho da edge function). */

export function withinBankerQuietHours(hourBrt: number): boolean {
  return hourBrt < 8 || hourBrt >= 21;
}

export function isBankerStopCommand(text: string): boolean {
  const normalized = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase();
  return /^(parar|pare|stop|cancelar avisos|cancela avisos|desligar avisos|nao quero mais avisos)$/.test(
    normalized,
  );
}

/** Som curto de alerta do banker — uma vez por lote; falha silenciosa. */

let lastPlay = 0;

export function playBankerAlertSound() {
  const now = Date.now();
  if (now - lastPlay < 2500) return;
  lastPlay = now;
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    const t = ctx.currentTime;
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.start(t);
    osc.stop(t + 0.2);
    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    /* autoplay / unsupported */
  }
}

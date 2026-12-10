import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { SlidersHorizontal, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerTrigger } from '@/components/ui/drawer';
import { MEMORY_CHOICES, clearUserMemory, declarePreferences, readUserMemory, setChatPreference, setRadarConsent, subscribeUserMemory, type PreferenceKey } from '@/services/alfred/userMemoryService';
import { loadEventRadar, type EventRadar } from '@/services/alfred/eventRadar';
import { toast } from 'sonner';
import { useLanguage } from '@/contexts/LanguageContext';
import { intlLocale, type MessageKey } from '@/lib/i18n/messages';

/** Stored preference values stay PT (canonical); labels are translated for display. */
const CHOICE_LABEL_KEYS: Record<string, MessageKey> = {
  Conservador: 'memory.choiceConservative',
  Moderado: 'memory.choiceModerate',
  Arrojado: 'memory.choiceAggressive',
  'Até 1 ano': 'memory.choiceHorizon1',
  '1 a 5 anos': 'memory.choiceHorizon15',
  'Mais de 5 anos': 'memory.choiceHorizon5',
  Tecnologia: 'memory.choiceTech',
  'Ativos reais (RWA)': 'memory.choiceRwa',
  Criptomoedas: 'memory.choiceCrypto',
  Rendimentos: 'memory.choiceYields',
};

const SECTION_TITLE_KEYS: Record<PreferenceKey, MessageKey> = {
  profile: 'memory.profile',
  horizon: 'memory.horizon',
  interests: 'memory.interests',
};

function sentimentLabelKey(v: number): MessageKey {
  return v <= 24
    ? 'sentiment.extremeFear'
    : v <= 44
      ? 'sentiment.fear'
      : v <= 55
        ? 'sentiment.neutral'
        : v <= 75
          ? 'sentiment.greed'
          : 'sentiment.extremeGreed';
}

export const ChatMemoryOptions = React.memo(({ owner, tokens }: { owner?: string; tokens: Array<{ mint: string; amount: number }> }) => {
  const { locale, t } = useLanguage();
  const dateLocale = intlLocale(locale);
  const memory = useSyncExternalStore(subscribeUserMemory, () => readUserMemory(owner));
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Record<PreferenceKey, string[]>>>({});
  const [confirmClear, setConfirmClear] = useState(false);
  const [radar, setRadar] = useState<EventRadar | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    setDraft(Object.fromEntries(Object.keys(MEMORY_CHOICES).map(k => [k, memory.preferences.filter(p => p.key === k).map(p => p.value)])));
    setConfirmClear(false);
  }, [memory, open]);
  useEffect(() => {
    let active = true;
    setRadar(null);
    if (!open || !owner || (!memory.radar.sentiment && !memory.radar.earnings)) { setLoading(false); return; }
    setLoading(true);
    void loadEventRadar(memory, tokens).then(data => { if (active) setRadar(data); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [open, owner, memory, tokens]);
  const safely = (action: () => void) => { try { action(); } catch { toast.error(t('memory.saveError')); } };
  const choiceLabel = (value: string) => {
    const key = CHOICE_LABEL_KEYS[value];
    return key ? t(key) : value;
  };
  return <>
    <div className="flex items-center justify-end">
      <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
        <DrawerTrigger asChild><Button variant="ghost" size="icon" aria-label={t('memory.title')} title={t('memory.title')} className="h-11 w-11 shrink-0"><SlidersHorizontal className="h-5 w-5" /></Button></DrawerTrigger>
        <DrawerContent><div className="mx-auto w-full max-w-lg">
          <DrawerHeader><DrawerTitle>{t('memory.title')}</DrawerTitle><DrawerDescription>{t('memory.description')}</DrawerDescription></DrawerHeader>
          <div className="space-y-5 px-4 pb-6">
            {!owner && <p className="text-sm text-muted-foreground">{t('memory.signIn')}</p>}
            <label className="flex items-center justify-between gap-3 text-sm font-medium">{t('memory.enabled')}<Switch disabled={!owner} checked={memory.enabled !== false} onCheckedChange={enabled => owner && safely(() => setChatPreference(owner, 'enabled', enabled))} /></label>
            <label className="flex items-center justify-between gap-3 text-sm font-medium">{t('memory.eyeTracking')}<Switch disabled={!owner} checked={memory.eyeTracking !== false} onCheckedChange={enabled => owner && safely(() => setChatPreference(owner, 'eyeTracking', enabled))} /></label>
            <section className="space-y-2"><h3 className="text-sm font-medium">{t('memory.whatRemembers')}</h3>
              {memory.preferences.length ? memory.preferences.map(p => <p key={`${p.key}:${p.value}`} className="text-sm">{choiceLabel(p.value)}<span className="block text-xs text-muted-foreground">{t('memory.declaredAt')} {new Date(p.declaredAt).toLocaleDateString(dateLocale)}</span></p>) : <p className="text-sm text-muted-foreground">{t('memory.none')}</p>}
              <p className="text-xs text-muted-foreground">{t('memory.hint')}</p>
            </section>
            {(Object.entries(MEMORY_CHOICES) as [PreferenceKey, string[]][]).map(([key, values]) => <fieldset key={key} className="space-y-2" disabled={!owner || memory.enabled === false}>
              <legend className="mb-2 text-sm font-medium">{t(SECTION_TITLE_KEYS[key])}</legend>
              {values.map(value => <label key={value} className="flex items-center gap-2 text-sm"><Checkbox checked={draft[key]?.includes(value) ?? false} onCheckedChange={checked => setDraft(prev => ({ ...prev, [key]: checked ? key === 'interests' ? [...(prev[key] ?? []), value] : [value] : (prev[key] ?? []).filter(v => v !== value) }))} />{choiceLabel(value)}</label>)}
            </fieldset>)}
            <Button disabled={!owner || memory.enabled === false} onClick={() => owner && safely(() => { declarePreferences(owner, draft); toast.success(t('memory.saved')); })}>{t('memory.save')}</Button>
            <section className="space-y-3 border-t border-border pt-4"><h3 className="text-sm font-medium">{t('memory.radarTitle')}</h3>
              <p className="text-sm text-muted-foreground">{t('memory.radarDesc')}</p>
              {(['sentiment', 'earnings'] as const).map(topic => <label key={topic} className="flex items-center gap-2 text-sm"><Checkbox disabled={!owner} checked={memory.radar[topic]} onCheckedChange={enabled => owner && safely(() => setRadarConsent(owner, topic, enabled === true))} />{topic === 'sentiment' ? t('memory.sentiment') : t('memory.earnings')}</label>)}
              <p className="text-xs text-muted-foreground">{t('memory.radarHint')}</p>
            </section>
            <Button variant="destructive" disabled={!owner} onClick={() => confirmClear && owner ? safely(() => { clearUserMemory(owner); toast.success(t('memory.cleared')); }) : setConfirmClear(true)}><Trash2 className="mr-2 h-4 w-4" />{confirmClear ? t('memory.clearConfirm') : t('memory.clear')}</Button>
    {(memory.radar.earnings || memory.radar.sentiment) && <section aria-label={t('memory.radarEvents')} className="space-y-2 border-b border-border px-1 pb-3 text-sm">
      <h3 className="font-medium">{t('memory.radarEvents')}</h3>
      {loading && <p className="text-muted-foreground">{t('memory.consulting')}</p>}
      {radar?.sentiment && <p>{t('memory.fearGreed')}: {radar.sentiment.value}/100, {t(sentimentLabelKey(radar.sentiment.value))}. {t('memory.fearGreedNotSignal')}<span className="block text-xs text-muted-foreground">Alternative.me · {new Date(radar.sentiment.at).toLocaleDateString(dateLocale)}</span></p>}
      {radar?.earnings.map(a => <a key={`${a.symbol}:${a.id}`} href={a.url} target="_blank" rel="noopener noreferrer" className="block underline underline-offset-4">{a.symbol}: {a.title}<span className="block text-xs text-muted-foreground">{a.source} · {new Date(a.date).toLocaleDateString(dateLocale)}</span></a>)}
      {radar?.unavailable.map(message => <p key={message} className="text-muted-foreground">{message}</p>)}
      {radar && !radar.sentiment && memory.radar.sentiment && !radar.unavailable.some(s => /Sentimento/.test(s)) && <p className="text-muted-foreground">{t('memory.noExtreme')}</p>}
    </section>}
          </div>
        </div></DrawerContent>
      </Drawer>
    </div>
  </>;
});
ChatMemoryOptions.displayName = 'ChatMemoryOptions';

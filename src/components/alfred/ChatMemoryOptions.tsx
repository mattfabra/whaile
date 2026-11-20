import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { SlidersHorizontal, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerTrigger } from '@/components/ui/drawer';
import { MEMORY_CHOICES, clearUserMemory, declarePreferences, readUserMemory, setChatPreference, setRadarConsent, subscribeUserMemory, type PreferenceKey } from '@/services/alfred/userMemoryService';
import { loadEventRadar, type EventRadar } from '@/services/alfred/eventRadar';
import { fearGreedLabel } from '@/services/market/fearGreed';
import { toast } from 'sonner';

export const ChatMemoryOptions = React.memo(({ owner, tokens }: { owner?: string; tokens: Array<{ mint: string; amount: number }> }) => {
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
  const safely = (action: () => void) => { try { action(); } catch { toast.error('Não foi possível salvar neste navegador.'); } };
  return <>
    <div className="flex items-center justify-end">
      <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
        <DrawerTrigger asChild><Button variant="ghost" size="icon" aria-label="Memória e acompanhamento" title="Memória e acompanhamento" className="h-11 w-11 shrink-0"><SlidersHorizontal className="h-5 w-5" /></Button></DrawerTrigger>
        <DrawerContent><div className="mx-auto w-full max-w-lg">
          <DrawerHeader><DrawerTitle>Memória e acompanhamento</DrawerTitle><DrawerDescription>Somente preferências que você declarar. Salvas neste navegador, separadas por conta. Não são compartilhadas com o WhatsApp.</DrawerDescription></DrawerHeader>
          <div className="space-y-5 px-4 pb-6">
            {!owner && <p className="text-sm text-muted-foreground">Entre na sua conta para guardar preferências.</p>}
            <label className="flex items-center justify-between gap-3 text-sm font-medium">Memória<Switch disabled={!owner} checked={memory.enabled !== false} onCheckedChange={enabled => owner && safely(() => setChatPreference(owner, 'enabled', enabled))} /></label>
            <label className="flex items-center justify-between gap-3 text-sm font-medium">Olhar do mascote<Switch disabled={!owner} checked={memory.eyeTracking !== false} onCheckedChange={enabled => owner && safely(() => setChatPreference(owner, 'eyeTracking', enabled))} /></label>
            <section className="space-y-2"><h3 className="text-sm font-medium">O que o Whaile lembra</h3>
              {memory.preferences.length ? memory.preferences.map(p => <p key={`${p.key}:${p.value}`} className="text-sm">{p.value}<span className="block text-xs text-muted-foreground">Declarado por você em {new Date(p.declaredAt).toLocaleDateString('pt-BR')}</span></p>) : <p className="text-sm text-muted-foreground">Nenhuma preferência salva.</p>}
              <p className="text-xs text-muted-foreground">Ao conversar, as preferências salvas são enviadas ao Whaile para adaptar a resposta. Não constituem avaliação formal de perfil. Limpar não apaga conversas anteriores.</p>
            </section>
            {(Object.entries(MEMORY_CHOICES) as [PreferenceKey, string[]][]).map(([key, values]) => <fieldset key={key} className="space-y-2" disabled={!owner || memory.enabled === false}>
              <legend className="mb-2 text-sm font-medium">{key === 'profile' ? 'Perfil declarado' : key === 'horizon' ? 'Prazo de interesse' : 'Interesses'}</legend>
              {values.map(value => <label key={value} className="flex items-center gap-2 text-sm"><Checkbox checked={draft[key]?.includes(value) ?? false} onCheckedChange={checked => setDraft(prev => ({ ...prev, [key]: checked ? key === 'interests' ? [...(prev[key] ?? []), value] : [value] : (prev[key] ?? []).filter(v => v !== value) }))} />{value}</label>)}
            </fieldset>)}
            <Button disabled={!owner || memory.enabled === false} onClick={() => owner && safely(() => { declarePreferences(owner, draft); toast.success('Preferências salvas.'); })}>Salvar preferências</Button>
            <section className="space-y-3 border-t border-border pt-4"><h3 className="text-sm font-medium">Acompanhamento no chat</h3>
              <p className="text-sm text-muted-foreground">Você gostaria de acompanhar mudanças extremas de sentimento ou notícias de resultados das suas xStocks? As leituras acontecem com este chat aberto; não há notificações fora dele.</p>
              {(['sentiment', 'earnings'] as const).map(topic => <label key={topic} className="flex items-center gap-2 text-sm"><Checkbox disabled={!owner} checked={memory.radar[topic]} onCheckedChange={enabled => owner && safely(() => setRadarConsent(owner, topic, enabled === true))} />{topic === 'sentiment' ? 'Ativar acompanhamento de medo e ganância' : 'Ativar acompanhamento de resultados das xStocks'}</label>)}
              <p className="text-xs text-muted-foreground">Resultados publicados, não calendário de divulgação. Até três ações por leitura. Nenhuma operação será iniciada.</p>
            </section>
            <Button variant="destructive" disabled={!owner} onClick={() => confirmClear && owner ? safely(() => { clearUserMemory(owner); toast.success('Memória e acompanhamento apagados.'); }) : setConfirmClear(true)}><Trash2 className="mr-2 h-4 w-4" />{confirmClear ? 'Confirmar exclusão das preferências' : 'Limpar memória / Esquecer preferências'}</Button>
    {(memory.radar.earnings || memory.radar.sentiment) && <section aria-label="Radar de eventos" className="space-y-2 border-b border-border px-1 pb-3 text-sm">
      <h3 className="font-medium">Radar de eventos</h3>
      {loading && <p className="text-muted-foreground">Consultando fontes...</p>}
      {radar?.sentiment && <p>Medo e ganância: {radar.sentiment.value}/100, {fearGreedLabel(radar.sentiment.value)}. Não é sinal de compra ou venda.<span className="block text-xs text-muted-foreground">Alternative.me · {new Date(radar.sentiment.at).toLocaleDateString('pt-BR')}</span></p>}
      {radar?.earnings.map(a => <a key={`${a.symbol}:${a.id}`} href={a.url} target="_blank" rel="noopener noreferrer" className="block underline underline-offset-4">{a.symbol}: {a.title}<span className="block text-xs text-muted-foreground">{a.source} · {new Date(a.date).toLocaleDateString('pt-BR')}</span></a>)}
      {radar?.unavailable.map(message => <p key={message} className="text-muted-foreground">{message}</p>)}
      {radar && !radar.sentiment && memory.radar.sentiment && !radar.unavailable.some(s => /Sentimento/.test(s)) && <p className="text-muted-foreground">Sem leitura extrema de medo ou ganância.</p>}
    </section>}
          </div>
        </div></DrawerContent>
      </Drawer>
    </div>
  </>;
});
ChatMemoryOptions.displayName = 'ChatMemoryOptions';
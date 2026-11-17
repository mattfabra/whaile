import { useEffect, useState } from "react";
import { Building2, Link2, Unlink, RefreshCw, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { WhaileLoading } from "@/components/whaile/WhaileLoading";
import { exchangeRequest, notifyExchangeChange, type ExchangeAccount, type ExchangeProvider } from "@/services/exchanges/exchangeAccounts";
import { toast } from "sonner";
import { z } from "zod";

const credentialsSchema = z.object({ apiKey: z.string().trim().min(16).max(300), secret: z.string().min(16).max(6000) });
const labels = { coinbase: "Coinbase", binance: "Binance" };

export function ExchangeAccountsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [accounts, setAccounts] = useState<ExchangeAccount[]>([]);
  const [provider, setProvider] = useState<ExchangeProvider | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [secret, setSecret] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true); setError("");
    try { const data = await exchangeRequest<{ accounts: ExchangeAccount[] }>({ action: "balances" }); setAccounts(data.accounts); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível consultar as corretoras."); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    if (open) { void load(); }
    else { setApiKey(""); setSecret(""); setProvider(null); setAccepted(false); }
  }, [open]);
  const connect = async () => {
    if (!provider || !accepted || busy) return;
    const parsed = credentialsSchema.safeParse({ apiKey, secret });
    if (!parsed.success) { setError("Confira a chave API e a chave secreta da corretora."); return; }
    setBusy(true); setError("");
    try {
      await exchangeRequest({ action: "connect", provider, ...parsed.data });
      // Credentials are never persisted in browser storage or included in chat.
      setApiKey(""); setSecret(""); setProvider(null); setAccepted(false);
      notifyExchangeChange(); toast.success(`${labels[provider]} conectada.`); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível conectar."); }
    finally { setBusy(false); }
  };
  const disconnect = async (selected: ExchangeProvider) => {
    if (busy) return;
    setBusy(true); setError("");
    try { await exchangeRequest({ action: "disconnect", provider: selected }); notifyExchangeChange(); toast.success(`${labels[selected]} desconectada.`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Não foi possível desconectar."); }
    finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={next => { if (!busy) onOpenChange(next); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Conectar corretora</DialogTitle>
          <DialogDescription>Suas contas Coinbase e Binance, separadas da sua carteira Solana.</DialogDescription>
        </DialogHeader>
        {loading ? <WhaileLoading size={48} text="Consultando corretoras" /> : (
          <div className="divide-y divide-border">
            {(["coinbase", "binance"] as const).map(p => {
              const account = accounts.find(a => a.provider === p);
              return <section key={p} className="py-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" /><div><h3 className="font-semibold">{labels[p]}</h3><p className="text-xs text-muted-foreground">{account ? account.error ? "Verificação necessária" : "Conectada" : "Não conectada"}</p></div></div>
                  {account ? <Button variant="outline" size="sm" disabled={busy} onClick={() => disconnect(p)}><Unlink className="mr-1.5 h-4 w-4" />Desconectar</Button> : <Button variant="outline" size="sm" disabled={busy} onClick={() => { setProvider(p); setApiKey(""); setSecret(""); setAccepted(false); setError(""); }}><Link2 className="mr-1.5 h-4 w-4" />Conectar</Button>}
                </div>
                {account?.error ? <p className="text-xs text-destructive" role="status">{account.error}</p> : account && <dl className="space-y-2 text-sm">
                  {account.balances.filter(b => Number(b.available) > 0 || Number(b.held) > 0).map((b, index) => <div key={`${b.currency}-${index}`} className="flex justify-between gap-2"><dt>{b.currency}</dt><dd className="text-right tabular-nums">{Number(b.available).toLocaleString("pt-BR", { maximumFractionDigits: 8 })}<span className="block text-[11px] text-muted-foreground">Disponível{Number(b.held) > 0 ? ` · ${Number(b.held).toLocaleString("pt-BR", { maximumFractionDigits: 8 })} reservado` : ""}</span></dd></div>)}
                  {!account.balances.some(b => Number(b.available) > 0 || Number(b.held) > 0) && <p className="text-xs text-muted-foreground">Nenhum saldo disponível.</p>}
                  {account.at && <p className="text-[11px] text-muted-foreground">Consulta {new Date(account.at).toLocaleTimeString("pt-BR")}</p>}
                </dl>}
              </section>;
            })}
          </div>
        )}
        {provider && <form className="space-y-3 border-t border-border pt-4" onSubmit={e => { e.preventDefault(); void connect(); }} autoComplete="off">
          <h3 className="text-sm font-semibold">Sua chave {labels[provider]}</h3>
          <label className="block space-y-1 text-xs text-muted-foreground"><span>Chave API</span><Input aria-label="Chave API" value={apiKey} onChange={e => setApiKey(e.target.value)} maxLength={300} autoComplete="off" spellCheck={false} disabled={busy} /></label>
          <label className="block space-y-1 text-xs text-muted-foreground"><span>{provider === "coinbase" ? "Chave secreta CDP" : "Secret da API"}</span><Textarea aria-label="Chave secreta da corretora" value={secret} onChange={e => setSecret(e.target.value)} maxLength={6000} autoComplete="off" spellCheck={false} className="min-h-20 font-mono text-xs [-webkit-text-security:disc]" disabled={busy} /></label>
          <p className="text-xs leading-relaxed text-muted-foreground">{provider === "coinbase" ? "Ative somente View e Trade. Desative Transfer, Receive, Export e Manage. Aceitamos CDP Ed25519 ou ECDSA PKCS#8." : "Ative leitura e negociação spot. Desative saques, transferências internas, transferências universais, margem e futuros."}</p>
          <p className="text-xs leading-relaxed text-muted-foreground">Use somente chaves da sua própria conta e respeite as condições da corretora. Restrições de IP devem corresponder ao serviço autorizado; não use o IP local do seu celular.</p>
          <div className="flex items-start gap-2"><Checkbox id="exchange-key-owner" checked={accepted} onCheckedChange={v => setAccepted(v === true)} disabled={busy} /><label htmlFor="exchange-key-owner" className="text-xs leading-relaxed">Esta chave pertence à minha conta e não permite saques ou transferências.</label></div>
          <div className="flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 shrink-0 text-primary" /><p>Credenciais criptografadas no servidor. Nenhuma compra é enviada ao conectar.</p></div>
          <div className="flex gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => { setProvider(null); setApiKey(""); setSecret(""); }}>Cancelar</Button><Button type="submit" disabled={busy || !accepted || !apiKey || !secret} className="flex-1">{busy ? "Verificando..." : "Verificar e conectar"}</Button></div>
        </form>}
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
        <Button variant="ghost" size="sm" disabled={loading || busy} onClick={() => load()}><RefreshCw className="mr-2 h-4 w-4" />Atualizar contas</Button>
      </DialogContent>
    </Dialog>
  );
}
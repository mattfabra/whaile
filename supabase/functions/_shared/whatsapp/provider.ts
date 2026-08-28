// Camada de provedor de WhatsApp.
// Hoje: Z-API. Depois: Meta WhatsApp Cloud API (oficial).
// Trocar de provedor = mudar a env WHATSAPP_PROVIDER ("zapi" | "meta").
// Nenhuma regra de negócio depende do provedor.

export interface InboundMessage {
  providerMessageId: string;
  phone: string;
  text: string;
  audio?: { ref: string; mime?: string };
  fromMe: boolean;
}

export interface WhatsAppProvider {
  name: string;
  sendText(phone: string, message: string): Promise<boolean>;
  sendLink(phone: string, message: string, url: string): Promise<boolean>;
  sendImage(phone: string, imageUrl: string, caption?: string): Promise<boolean>;
  downloadMedia(ref: string): Promise<{ bytes: Uint8Array; mime: string } | null>;
  parseInbound(body: any): InboundMessage | null;
}

export function normalizePhone(phone: string): string {
  return String(phone || "").replace(/[^0-9]/g, "");
}

// ---------------- Z-API ----------------

const zapiBase = () => {
  const id = Deno.env.get("ZAPI_INSTANCE_ID");
  const token = Deno.env.get("ZAPI_TOKEN");
  if (!id || !token) return null;
  return `https://api.z-api.io/instances/${id}/token/${token}`;
};

const zapiProvider: WhatsAppProvider = {
  name: "zapi",

  async sendText(phone, message) {
    const base = zapiBase();
    if (!base) {
      console.error("[whatsapp] Z-API não configurada");
      return false;
    }
    try {
      const clientToken = Deno.env.get("ZAPI_CLIENT_TOKEN") || "";
      const res = await fetch(`${base}/send-text`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(clientToken ? { "Client-Token": clientToken } : {}),
        },
        body: JSON.stringify({ phone: normalizePhone(phone), message }),
      });
      if (!res.ok) console.error("[whatsapp] zapi send falhou:", res.status, await res.text());
      return res.ok;
    } catch (e) {
      console.error("[whatsapp] zapi send erro:", e);
      return false;
    }
  },

  async sendLink(phone, message, url) {
    return await zapiProvider.sendText(phone, `${message}\n${url}`);
  },

  async sendImage(phone, imageUrl, caption) {
    const base = zapiBase();
    if (!base) return false;
    try {
      const clientToken = Deno.env.get("ZAPI_CLIENT_TOKEN") || "";
      const res = await fetch(`${base}/send-image`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(clientToken ? { "Client-Token": clientToken } : {}),
        },
        body: JSON.stringify({
          phone: normalizePhone(phone),
          image: imageUrl,
          caption: caption || "",
        }),
      });
      if (!res.ok) console.error("[whatsapp] zapi send-image falhou:", res.status, await res.text());
      return res.ok;
    } catch (e) {
      console.error("[whatsapp] zapi send-image erro:", e);
      return false;
    }
  },


  async downloadMedia(ref) {
    try {
      const res = await fetch(ref);
      if (!res.ok) return null;
      const mime = res.headers.get("content-type") || "audio/ogg";
      return { bytes: new Uint8Array(await res.arrayBuffer()), mime };
    } catch (e) {
      console.error("[whatsapp] zapi download erro:", e);
      return null;
    }
  },

  parseInbound(body) {
    if (!body) return null;
    const phone = normalizePhone(body.phone || body.message?.phone || "");
    if (!phone) return null;

    const providerMessageId = String(
      body.messageId || body.id || body.message?.messageId || `${phone}-${Date.now()}`
    );
    const fromMe = Boolean(body.fromMe);

    let text = "";
    if (typeof body.text === "string") text = body.text;
    else if (body.text?.message) text = body.text.message;
    else if (body.message?.body) text = body.message.body;
    else if (body.message?.text) text = body.message.text;

    const audioUrl = body.audio?.audioUrl || body.audio?.url || body.message?.audio?.audioUrl;
    const audio = audioUrl
      ? { ref: String(audioUrl), mime: body.audio?.mimeType || "audio/ogg" }
      : undefined;

    if (!text && !audio) return null;
    return { providerMessageId, phone, text: text || "", audio, fromMe };
  },
};

// ---------------- Meta WhatsApp Cloud API ----------------

const metaProvider: WhatsAppProvider = {
  name: "meta",

  async sendText(phone, message) {
    const token = Deno.env.get("META_WHATSAPP_TOKEN");
    const phoneId = Deno.env.get("META_WHATSAPP_PHONE_ID");
    if (!token || !phoneId) {
      console.error("[whatsapp] Meta Cloud API não configurada");
      return false;
    }
    try {
      const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalizePhone(phone),
          type: "text",
          text: { preview_url: true, body: message },
        }),
      });
      if (!res.ok) console.error("[whatsapp] meta send falhou:", res.status, await res.text());
      return res.ok;
    } catch (e) {
      console.error("[whatsapp] meta send erro:", e);
      return false;
    }
  },

  async sendLink(phone, message, url) {
    return await metaProvider.sendText(phone, `${message}\n${url}`);
  },

  async sendImage(phone, imageUrl, caption) {
    const token = Deno.env.get("META_WHATSAPP_TOKEN");
    const phoneId = Deno.env.get("META_WHATSAPP_PHONE_ID");
    if (!token || !phoneId) return false;
    try {
      const res = await fetch(`https://graph.facebook.com/v20.0/${phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalizePhone(phone),
          type: "image",
          image: { link: imageUrl, caption: caption || "" },
        }),
      });
      if (!res.ok) console.error("[whatsapp] meta send-image falhou:", res.status, await res.text());
      return res.ok;
    } catch (e) {
      console.error("[whatsapp] meta send-image erro:", e);
      return false;
    }
  },


  async downloadMedia(ref) {
    const token = Deno.env.get("META_WHATSAPP_TOKEN");
    if (!token) return null;
    try {
      const metaRes = await fetch(`https://graph.facebook.com/v20.0/${ref}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!metaRes.ok) return null;
      const meta = await metaRes.json();
      if (!meta?.url) return null;
      const fileRes = await fetch(meta.url, { headers: { Authorization: `Bearer ${token}` } });
      if (!fileRes.ok) return null;
      return {
        bytes: new Uint8Array(await fileRes.arrayBuffer()),
        mime: meta.mime_type || fileRes.headers.get("content-type") || "audio/ogg",
      };
    } catch (e) {
      console.error("[whatsapp] meta download erro:", e);
      return null;
    }
  },

  parseInbound(body) {
    try {
      const value = body?.entry?.[0]?.changes?.[0]?.value;
      const msg = value?.messages?.[0];
      if (!msg) return null;

      const phone = normalizePhone(msg.from);
      const providerMessageId = String(msg.id);

      if (msg.type === "text") {
        return { providerMessageId, phone, text: msg.text?.body || "", fromMe: false };
      }
      if (msg.type === "audio" || msg.type === "voice") {
        return {
          providerMessageId,
          phone,
          text: "",
          audio: { ref: String(msg.audio?.id), mime: msg.audio?.mime_type || "audio/ogg" },
          fromMe: false,
        };
      }
      if (msg.type === "interactive") {
        const t =
          msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title || "";
        return { providerMessageId, phone, text: t, fromMe: false };
      }
      return null;
    } catch {
      return null;
    }
  },
};

export function getWhatsAppProvider(): WhatsAppProvider {
  const configured = (Deno.env.get("WHATSAPP_PROVIDER") || "").toLowerCase();
  if (configured === "meta") return metaProvider;
  if (configured === "zapi") return zapiProvider;
  // Auto: se as credenciais da Meta existirem, prefira o canal oficial.
  if (Deno.env.get("META_WHATSAPP_TOKEN") && Deno.env.get("META_WHATSAPP_PHONE_ID")) {
    return metaProvider;
  }
  return zapiProvider;
}

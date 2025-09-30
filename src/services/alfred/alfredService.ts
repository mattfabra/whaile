import { supabase } from "@/integrations/supabase/client";

async function queryAlfred(userMessage: string, userProfile?: string): Promise<{ reply?: string; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke("alfred-chat", {
      body: { userMessage, userProfile },
    });

    if (error) return { error: error.message };
    if (data?.reply) return { reply: data.reply };
    return { error: data?.error || "Falha ao obter resposta" };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export { queryAlfred };
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { verifyMessage } from "https://esm.sh/ethers@6.13.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { walletAddress, message, signature } = await req.json();

    if (!walletAddress || !message || !signature) {
      return new Response(
        JSON.stringify({ valid: false, error: "Parâmetros inválidos" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let recovered = "";
    try {
      recovered = verifyMessage(message, signature);
    } catch (e) {
      return new Response(
        JSON.stringify({ valid: false, error: "Assinatura inválida" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const valid = recovered.toLowerCase() === String(walletAddress).toLowerCase();

    return new Response(JSON.stringify({ valid }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ valid: false, error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
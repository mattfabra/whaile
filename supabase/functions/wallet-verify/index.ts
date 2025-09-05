import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { verifyMessage } from "https://esm.sh/ethers@6.13.2";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    
    // Handle GET request for nonce generation
    if (req.method === "GET") {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!
      );
      
      const { data, error } = await supabase.rpc("generate_auth_nonce");
      
      if (error) {
        console.error("Error generating nonce:", error);
        return new Response(
          JSON.stringify({ error: "Failed to generate nonce" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(JSON.stringify({ nonce: data }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Handle POST request for signature verification
    const { walletAddress, message, signature, nonce, userId } = await req.json();

    if (!walletAddress || !message || !signature || !nonce) {
      return new Response(
        JSON.stringify({ valid: false, error: "Missing required parameters" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the message contains the nonce
    if (!message.includes(nonce)) {
      return new Response(
        JSON.stringify({ valid: false, error: "Message must contain the nonce" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize service role client for secure operations
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Consume the nonce to prevent replay attacks
    const { data: nonceValid, error: nonceError } = await supabase.rpc(
      "consume_auth_nonce",
      { p_nonce: nonce }
    );

    if (nonceError || !nonceValid) {
      return new Response(
        JSON.stringify({ valid: false, error: "Invalid or expired nonce" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the signature
    let recovered = "";
    try {
      recovered = verifyMessage(message, signature);
    } catch (e) {
      console.error("Signature verification error:", e);
      return new Response(
        JSON.stringify({ valid: false, error: "Invalid signature" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const valid = recovered.toLowerCase() === String(walletAddress).toLowerCase();

    if (valid && userId) {
      // Update wallet verification using secure admin function
      const { error: walletError } = await supabase.rpc("admin_set_wallet", {
        p_user_id: userId,
        p_wallet: walletAddress,
        p_verified: true,
        p_last_conn: new Date().toISOString()
      });

      if (walletError) {
        console.error("Wallet update error:", walletError);
        return new Response(
          JSON.stringify({ valid: false, error: "Failed to update wallet verification" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(JSON.stringify({ valid }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Unexpected error:", e);
    return new Response(JSON.stringify({ valid: false, error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { verifyMessage } from "https://esm.sh/ethers@6.13.2";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.52.0";
import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { resolveCaller } from "../_shared/guard.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Input validation schema — userId do corpo é ignorado; vínculo usa só o JWT.
const VerifyRequestSchema = z.object({
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid wallet address'),
  message: z.string().min(1).max(1000, 'Message too long'),
  signature: z.string().regex(/^0x[a-fA-F0-9]{130,132}$/, 'Invalid signature format'),
  nonce: z.string().regex(/^[a-f0-9]{32,64}$/, 'Invalid nonce format'),
  userId: z.string().uuid('Invalid user ID').optional()
});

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
        console.error("Error generating nonce:", {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint
        });
        return new Response(
          JSON.stringify({ 
            error: "Failed to generate nonce",
            details: error.message,
            hint: error.hint || "Database extension may not be enabled"
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(JSON.stringify({ nonce: data }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Handle POST request for signature verification
    const body = await req.json();
    
    // Validate input
    let validated;
    try {
      validated = VerifyRequestSchema.parse(body);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return new Response(
          JSON.stringify({ 
            valid: false, 
            error: "Invalid input parameters",
            details: error.errors.map(e => e.message)
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      throw error;
    }
    
    const { walletAddress, message, signature, nonce } = validated;
    const caller = await resolveCaller(req);
    if (caller.kind !== "user") {
      return new Response(
        JSON.stringify({ valid: false, error: "Authentication required" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    const userId = caller.userId;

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
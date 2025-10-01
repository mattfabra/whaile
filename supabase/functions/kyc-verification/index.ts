import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface KYCRequest {
  action: 'submit_basic' | 'submit_advanced' | 'check_status' | 'get_limits';
  documentType?: 'id' | 'passport' | 'driver_license' | 'proof_of_address';
  documentData?: string; // base64 or URL
}

interface KYCLimits {
  currentLevel: number;
  dailyLimit: number;
  perTransactionLimit: number;
  status: string;
  canUpgrade: boolean;
  nextLevel?: {
    level: number;
    dailyLimit: number;
    perTransactionLimit: number;
    requirements: string[];
  };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { action, documentType, documentData }: KYCRequest = await req.json();

    console.log(`[KYC] Processing action: ${action} for user: ${user.id}`);

    // Get current profile
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('kyc_level, kyc_status, user_id')
      .eq('user_id', user.id)
      .single();

    if (profileError) {
      throw new Error(`Profile not found: ${profileError.message}`);
    }

    switch (action) {
      case 'get_limits': {
        const limits = calculateKYCLimits(profile.kyc_level, profile.kyc_status);
        return new Response(
          JSON.stringify({ success: true, limits }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'check_status': {
        return new Response(
          JSON.stringify({
            success: true,
            status: {
              level: profile.kyc_level,
              status: profile.kyc_status,
              limits: calculateKYCLimits(profile.kyc_level, profile.kyc_status)
            }
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'submit_basic': {
        if (!documentType || !documentData) {
          throw new Error('Missing document information');
        }

        // Simulate document verification (in production, integrate with KYC provider)
        const isValid = await simulateDocumentVerification(documentType, documentData);

        if (!isValid) {
          throw new Error('Document verification failed');
        }

        // Update profile to KYC level 1
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            kyc_level: 1,
            kyc_status: 'verified_basic',
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);

        if (updateError) {
          throw new Error(`Failed to update KYC status: ${updateError.message}`);
        }

        console.log(`[KYC] User ${user.id} upgraded to level 1`);

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Basic KYC verification completed',
            newLevel: 1,
            limits: calculateKYCLimits(1, 'verified_basic')
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'submit_advanced': {
        if (!documentType || !documentData) {
          throw new Error('Missing document information');
        }

        if (profile.kyc_level < 1) {
          throw new Error('Must complete basic KYC first');
        }

        // Simulate advanced document verification
        const isValid = await simulateDocumentVerification(documentType, documentData);

        if (!isValid) {
          throw new Error('Document verification failed');
        }

        // Update profile to KYC level 2
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            kyc_level: 2,
            kyc_status: 'verified_advanced',
            updated_at: new Date().toISOString()
          })
          .eq('user_id', user.id);

        if (updateError) {
          throw new Error(`Failed to update KYC status: ${updateError.message}`);
        }

        console.log(`[KYC] User ${user.id} upgraded to level 2`);

        return new Response(
          JSON.stringify({
            success: true,
            message: 'Advanced KYC verification completed',
            newLevel: 2,
            limits: calculateKYCLimits(2, 'verified_advanced')
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        throw new Error('Invalid action');
    }
  } catch (error: any) {
    console.error('[KYC] Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
};

function calculateKYCLimits(level: number, status: string): KYCLimits {
  const limits: KYCLimits = {
    currentLevel: level,
    dailyLimit: 0,
    perTransactionLimit: 0,
    status: status,
    canUpgrade: false
  };

  switch (level) {
    case 0:
      limits.dailyLimit = 1000;
      limits.perTransactionLimit = 500;
      limits.canUpgrade = true;
      limits.nextLevel = {
        level: 1,
        dailyLimit: 10000,
        perTransactionLimit: 5000,
        requirements: ['Valid government-issued ID', 'Selfie verification']
      };
      break;
    case 1:
      limits.dailyLimit = 10000;
      limits.perTransactionLimit = 5000;
      limits.canUpgrade = true;
      limits.nextLevel = {
        level: 2,
        dailyLimit: -1, // unlimited
        perTransactionLimit: -1, // unlimited
        requirements: ['Proof of address', 'Enhanced identity verification']
      };
      break;
    case 2:
      limits.dailyLimit = -1; // unlimited
      limits.perTransactionLimit = -1; // unlimited
      limits.canUpgrade = false;
      break;
  }

  return limits;
}

async function simulateDocumentVerification(
  documentType: string,
  documentData: string
): Promise<boolean> {
  // In production, integrate with KYC providers like:
  // - Onfido
  // - Jumio
  // - Sumsub
  // - Persona
  
  console.log(`[KYC] Simulating verification for document type: ${documentType}`);
  
  // Simulate processing delay
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  // Simulate 95% success rate
  return Math.random() > 0.05;
}

serve(handler);

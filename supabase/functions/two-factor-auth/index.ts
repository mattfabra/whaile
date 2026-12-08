import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { allowRate } from "../_shared/guard.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple TOTP implementation (Time-based One-Time Password)
function base32Encode(buffer: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0;
  let value = 0;
  let output = '';

  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;

    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }

  if (bits > 0) {
    output += alphabet[(value << (5 - bits)) & 31];
  }

  return output;
}

function generateSecret(): string {
  const buffer = new Uint8Array(20);
  crypto.getRandomValues(buffer);
  return base32Encode(buffer);
}

function base32Decode(input: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  input = input.toUpperCase().replace(/=+$/, '');
  
  let bits = 0;
  let value = 0;
  let index = 0;
  const output = new Uint8Array(Math.floor(input.length * 5 / 8));

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    const charValue = alphabet.indexOf(char);
    
    if (charValue === -1) continue;

    value = (value << 5) | charValue;
    bits += 5;

    if (bits >= 8) {
      output[index++] = (value >>> (bits - 8)) & 255;
      bits -= 8;
    }
  }

  return output;
}

async function generateTOTP(secret: string, timeStep: number = 30, stepOffset: number = 0): Promise<string> {
  const buffer = base32Decode(secret);
  const time = Math.floor(Date.now() / 1000 / timeStep) + stepOffset;
  
  const timeBuffer = new ArrayBuffer(8);
  const view = new DataView(timeBuffer);
  view.setBigUint64(0, BigInt(time), false);

  const key = await crypto.subtle.importKey(
    'raw',
    buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, timeBuffer);
  const signatureArray = new Uint8Array(signature);
  
  const offset = signatureArray[signatureArray.length - 1] & 0x0f;
  const binary = ((signatureArray[offset] & 0x7f) << 24) |
                 ((signatureArray[offset + 1] & 0xff) << 16) |
                 ((signatureArray[offset + 2] & 0xff) << 8) |
                 (signatureArray[offset + 3] & 0xff);

  const otp = binary % 1000000;
  return otp.toString().padStart(6, '0');
}

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(String(a ?? ''));
  const bb = enc.encode(String(b ?? ''));
  let diff = ab.length ^ bb.length;
  const len = Math.max(ab.length, bb.length);
  for (let i = 0; i < len; i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

// Aceita o código do passo atual e dos passos vizinhos (±30s) para tolerar
// pequenas diferenças de relógio entre o celular e o servidor.
async function verifyTOTP(secret: string, code: string): Promise<boolean> {
  let valid = false;
  for (const offset of [-1, 0, 1]) {
    const expected = await generateTOTP(secret, 30, offset);
    if (constantTimeEqual(String(code), expected)) valid = true;
  }
  return valid;
}

function generateBackupCodes(count: number = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const buffer = new Uint8Array(4);
    crypto.getRandomValues(buffer);
    const code = Array.from(buffer)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
      .match(/.{1,4}/g)
      ?.join('-') || '';
    codes.push(code);
  }
  return codes;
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
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const { action, code, secret } = await req.json();

    // Limite de tentativas por usuário: código de 6 dígitos não pode ser
    // testado em força bruta.
    if ((action === 'verify' || action === 'validate') && !allowRate(`2fa:${user.id}`, 8, 5 * 60_000)) {
      return new Response(
        JSON.stringify({ error: 'Muitas tentativas. Aguarde alguns minutos e tente novamente.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // SETUP - Generate new 2FA secret and QR code
    if (action === 'setup') {
      const newSecret = generateSecret();
      const appName = 'Whaile DEX';
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, display_name')
        .eq('user_id', user.id)
        .single();

      const accountName = profile?.email || profile?.display_name || 'User';
      const otpAuthUrl = `otpauth://totp/${encodeURIComponent(appName)}:${encodeURIComponent(accountName)}?secret=${newSecret}&issuer=${encodeURIComponent(appName)}`;

      // Generate backup codes
      const backupCodes = generateBackupCodes();

      return new Response(
        JSON.stringify({
          secret: newSecret,
          qrCodeUrl: otpAuthUrl,
          backupCodes,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // VERIFY - Verify TOTP code and enable 2FA
    if (action === 'verify') {
      if (!code || !secret) {
        throw new Error('Code and secret are required');
      }

      const isValid = await verifyTOTP(secret, code);

      if (isValid) {
        // Store secret in dedicated table (service-role only access)
        const { error: secretError } = await supabase
          .from('user_2fa_secrets')
          .upsert({
            user_id: user.id,
            two_factor_secret: secret,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'user_id' });

        if (secretError) {
          console.error('Error storing 2FA secret:', secretError);
          throw secretError;
        }

        // Flip the public flag on the profile
        const { error: updateError } = await supabase
          .from('profiles')
          .update({
            two_factor_enabled: true,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user.id);

        if (updateError) {
          console.error('Error enabling 2FA:', updateError);
          throw updateError;
        }
      }

      return new Response(
        JSON.stringify({ valid: isValid }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // VALIDATE - Validate TOTP code during login
    if (action === 'validate') {
      if (!code) {
        throw new Error('Code is required');
      }

      const { data: profile, error: profileError } = await supabase
        .from('user_2fa_secrets')
        .select('two_factor_secret, backup_codes')
        .eq('user_id', user.id)
        .single();

      if (profileError || !profile) {
        throw new Error('User profile not found');
      }

      if (!profile.two_factor_secret) {
        throw new Error('2FA not enabled');
      }

      // Try TOTP code
      let isValid = await verifyTOTP(profile.two_factor_secret, code);

      // If TOTP fails, try backup codes
      if (!isValid && profile.backup_codes) {
        const backupCodes = profile.backup_codes as string[];
        const codeIndex = backupCodes.indexOf(code);
        
        if (codeIndex !== -1) {
          isValid = true;
          
          // Remove used backup code
          const newBackupCodes = backupCodes.filter((_, i) => i !== codeIndex);
          await supabase
            .from('user_2fa_secrets')
            .update({ backup_codes: newBackupCodes, updated_at: new Date().toISOString() })
            .eq('user_id', user.id);
        }
      }

      return new Response(
        JSON.stringify({ valid: isValid }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // DISABLE - Disable 2FA
    if (action === 'disable') {
      // Remove secret from dedicated table
      const { error: deleteError } = await supabase
        .from('user_2fa_secrets')
        .delete()
        .eq('user_id', user.id);

      if (deleteError) {
        throw deleteError;
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          two_factor_enabled: false,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);

      if (updateError) {
        throw updateError;
      }

      return new Response(
        JSON.stringify({ success: true }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // REGENERATE_BACKUP_CODES - Generate new backup codes
    if (action === 'regenerate_backup_codes') {
      const backupCodes = generateBackupCodes();

      const { error: updateError } = await supabase
        .from('user_2fa_secrets')
        .update({
          backup_codes: backupCodes,
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);

      if (updateError) {
        throw updateError;
      }

      return new Response(
        JSON.stringify({ backupCodes }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    throw new Error('Invalid action');

  } catch (error: any) {
    console.error('Error in 2FA function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
};

serve(handler);

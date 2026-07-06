import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import React from 'https://esm.sh/react@18.3.1?target=deno';
import { Resend } from 'https://esm.sh/resend@4.0.0?target=deno';
import { renderAsync } from 'https://esm.sh/@react-email/components@0.0.22?target=deno';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { VerificationEmail } from './_templates/verification-email.tsx';
import { WelcomeEmail } from './_templates/welcome-email.tsx';

const resend = new Resend(Deno.env.get('RESEND_API_KEY') as string);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const handler = async (req: Request): Promise<Response> => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, email, userId, userName } = await req.json();

    // Require a valid, non-anonymous user JWT for send_verification & send_welcome
    async function requireAuthedUser(): Promise<{ id: string; email?: string } | Response> {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error: uErr } = await supabase.auth.getUser(token);
      if (uErr || !user || (user as any).is_anonymous) {
        return new Response(JSON.stringify({ error: 'Unauthorized' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return { id: user.id, email: user.email };
    }

    // SEND_VERIFICATION - Send email verification link
    if (action === 'send_verification') {
      const authed = await requireAuthedUser();
      if (authed instanceof Response) return authed;
      if (!email || !userId) {
        throw new Error('Email and userId are required');
      }
      if (userId !== authed.id) {
        return new Response(JSON.stringify({ error: 'Forbidden' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (authed.email && authed.email.toLowerCase() !== String(email).toLowerCase()) {
        return new Response(JSON.stringify({ error: 'Forbidden: email mismatch' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }


      // Generate email verification link
      const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
        type: 'magiclink',
        email: email,
        options: {
          redirectTo: `${Deno.env.get('SUPABASE_URL')?.replace('supabase.co', 'lovableproject.com') || 'http://localhost:3000'}/`,
        }
      });

      if (linkError) {
        console.error('Error generating verification link:', linkError);
        throw linkError;
      }

      // Render email template
      const html = await renderAsync(
        React.createElement(VerificationEmail, {
          verificationUrl: linkData.properties.action_link,
          userName: userName || email.split('@')[0],
        })
      );

      // Send email via Resend
      const { error: sendError } = await resend.emails.send({
        from: 'WhAiLe DEX <noreply@resend.dev>',
        to: [email],
        subject: 'Confirme seu email - WhAiLe DEX',
        html,
      });

      if (sendError) {
        console.error('Error sending email:', sendError);
        throw sendError;
      }

      console.log('Verification email sent successfully to:', email);

      return new Response(
        JSON.stringify({ success: true, message: 'Verification email sent' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // SEND_WELCOME - Send welcome email after verification
    if (action === 'send_welcome') {
      const authed = await requireAuthedUser();
      if (authed instanceof Response) return authed;
      if (!email) {
        throw new Error('Email is required');
      }
      if (authed.email && authed.email.toLowerCase() !== String(email).toLowerCase()) {
        return new Response(JSON.stringify({ error: 'Forbidden: email mismatch' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }


      const dashboardUrl = `${Deno.env.get('SUPABASE_URL')?.replace('supabase.co', 'lovableproject.com') || 'http://localhost:3000'}/`;

      // Render welcome email template
      const html = await renderAsync(
        React.createElement(WelcomeEmail, {
          userName: userName || email.split('@')[0],
          dashboardUrl,
        })
      );

      // Send welcome email
      const { error: sendError } = await resend.emails.send({
        from: 'WhAiLe DEX <noreply@resend.dev>',
        to: [email],
        subject: 'Bem-vindo ao WhAiLe DEX! 🎉',
        html,
      });

      if (sendError) {
        console.error('Error sending welcome email:', sendError);
        throw sendError;
      }

      console.log('Welcome email sent successfully to:', email);

      return new Response(
        JSON.stringify({ success: true, message: 'Welcome email sent' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    // RESEND_VERIFICATION - Resend verification email
    if (action === 'resend_verification') {
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) {
        throw new Error('No authorization header');
      }

      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error: userError } = await supabase.auth.getUser(token);

      if (userError || !user) {
        throw new Error('Unauthorized');
      }

      // Get user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, display_name, email_verified')
        .eq('user_id', user.id)
        .single();

      if (profile?.email_verified) {
        return new Response(
          JSON.stringify({ success: false, message: 'Email already verified' }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      // Generate new verification link
      const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
        type: 'magiclink',
        email: profile?.email || user.email!,
        options: {
          redirectTo: `${Deno.env.get('SUPABASE_URL')?.replace('supabase.co', 'lovableproject.com') || 'http://localhost:3000'}/`,
        }
      });

      if (linkError) {
        console.error('Error generating verification link:', linkError);
        throw linkError;
      }

      // Render and send email
      const html = await renderAsync(
        React.createElement(VerificationEmail, {
          verificationUrl: linkData.properties.action_link,
          userName: profile?.display_name || profile?.email?.split('@')[0],
        })
      );

      const { error: sendError } = await resend.emails.send({
        from: 'WhAiLe DEX <noreply@resend.dev>',
        to: [profile?.email || user.email!],
        subject: 'Confirme seu email - WhAiLe DEX',
        html,
      });

      if (sendError) {
        console.error('Error sending email:', sendError);
        throw sendError;
      }

      console.log('Verification email resent to:', profile?.email || user.email);

      return new Response(
        JSON.stringify({ success: true, message: 'Verification email sent' }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      );
    }

    throw new Error('Invalid action');

  } catch (error: any) {
    console.error('Error in email-verification function:', error);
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

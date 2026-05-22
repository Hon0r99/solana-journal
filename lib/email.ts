import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Resend } from "resend";

// TODO: replace with a verified Resend domain sender before production.
const EMAIL_FROM = "Solana Trading Journal <onboarding@resend.dev>";

export async function sendMagicLinkEmail(to: string, link: string): Promise<void> {
  const { env } = getCloudflareContext();

  // Dev fallback: without a key, log the link so local sign-in still works.
  if (!env.RESEND_API_KEY) {
    console.warn(`[email] RESEND_API_KEY not set — magic link for ${to}: ${link}`);
    return;
  }

  const resend = new Resend(env.RESEND_API_KEY);
  const { error } = await resend.emails.send({
    from: EMAIL_FROM,
    to,
    subject: "Your sign-in link",
    html: magicLinkHtml(link),
  });
  if (error) {
    throw new Error(`Failed to send magic link email: ${error.message}`);
  }
}

function magicLinkHtml(link: string): string {
  return `
  <div style="font-family: -apple-system, system-ui, sans-serif; color: #18181b; max-width: 480px; margin: 0 auto;">
    <h1 style="font-size: 18px; font-weight: 600;">Sign in to Solana Trading Journal</h1>
    <p style="color: #52525b; font-size: 14px; line-height: 1.5;">
      Click the button below to sign in. This link expires in 15 minutes and can be used once.
    </p>
    <p style="margin: 24px 0;">
      <a href="${link}" style="background: #18181b; color: #fafafa; text-decoration: none; padding: 10px 18px; border-radius: 8px; font-size: 14px; font-weight: 500; display: inline-block;">
        Sign in
      </a>
    </p>
    <p style="color: #a1a1aa; font-size: 12px; line-height: 1.5;">
      If you didn't request this, you can safely ignore this email.
    </p>
  </div>`;
}

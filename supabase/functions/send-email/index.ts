import { Webhook } from "https://esm.sh/standardwebhooks@1.0.0";

type Action =
  | "signup"
  | "invite"
  | "magiclink"
  | "recovery"
  | "email_change"
  | "email"
  | "reauthentication"
  | "password_changed_notification"
  | "email_changed_notification"
  | "phone_changed_notification"
  | "identity_linked_notification"
  | "identity_unlinked_notification"
  | "mfa_factor_enrolled_notification"
  | "mfa_factor_unenrolled_notification";

type Template = {
  subject: string;
  heading: string;
  message: string;
  mode: "link" | "code" | "notice";
  button?: string;
};

type Event = {
  user: { email: string; new_email?: string };
  email_data: {
    email_action_type: Action;
    token?: string;
    token_hash?: string;
    token_new?: string;
    token_hash_new?: string;
    redirect_to?: string;
    site_url?: string;
  };
};

const templates: Record<Action, Template> = {
  signup: { subject: "Confirm your Taskora account", heading: "Verify your email", message: "Confirm your email address to finish creating your Taskora account.", mode: "link", button: "Verify email" },
  invite: { subject: "You are invited to Taskora", heading: "Accept your invitation", message: "Use the link below to accept your Taskora invitation.", mode: "link", button: "Accept invitation" },
  magiclink: { subject: "Your Taskora sign-in link", heading: "Sign in to Taskora", message: "Use the link below to sign in to your Taskora account.", mode: "link", button: "Sign in" },
  recovery: { subject: "Reset your Taskora password", heading: "Reset your password", message: "Use the link below to choose a new password.", mode: "link", button: "Reset password" },
  email_change: { subject: "Confirm your Taskora email change", heading: "Confirm your email address", message: "Use the link below to confirm this email address.", mode: "link", button: "Confirm email" },
  email: { subject: "Confirm your Taskora email", heading: "Confirm your email", message: "Use the link below to confirm your email address.", mode: "link", button: "Confirm email" },
  reauthentication: { subject: "Your Taskora verification code", heading: "Verify your identity", message: "Enter this verification code to continue:", mode: "code" },
  password_changed_notification: { subject: "Your Taskora password was changed", heading: "Password changed", message: "Your Taskora account password was changed.", mode: "notice" },
  email_changed_notification: { subject: "Your Taskora email was changed", heading: "Email address changed", message: "The email address for your Taskora account was changed.", mode: "notice" },
  phone_changed_notification: { subject: "Your Taskora phone number was changed", heading: "Phone number changed", message: "The phone number for your Taskora account was changed.", mode: "notice" },
  identity_linked_notification: { subject: "A sign-in method was linked to Taskora", heading: "Sign-in method linked", message: "A new sign-in method was linked to your Taskora account.", mode: "notice" },
  identity_unlinked_notification: { subject: "A sign-in method was removed from Taskora", heading: "Sign-in method removed", message: "A sign-in method was removed from your Taskora account.", mode: "notice" },
  mfa_factor_enrolled_notification: { subject: "Two-factor authentication enabled", heading: "Two-factor authentication enabled", message: "A two-factor authentication method was added to your Taskora account.", mode: "notice" },
  mfa_factor_unenrolled_notification: { subject: "A two-factor authentication method was removed", heading: "Two-factor authentication method removed", message: "A two-factor authentication method was removed from your Taskora account.", mode: "notice" },
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const asString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;
const escapeHtml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");

function parseEvent(value: unknown): Event {
  if (!isRecord(value) || !isRecord(value.user) || !isRecord(value.email_data)) {
    throw new Error("Invalid hook payload");
  }
  const email = asString(value.user.email);
  const action = asString(value.email_data.email_action_type);
  if (!email || !action || !Object.prototype.hasOwnProperty.call(templates, action)) {
    throw new Error("Missing email or unsupported email action");
  }
  const d = value.email_data;
  return {
    user: { email, new_email: asString(value.user.new_email) },
    email_data: {
      email_action_type: action as Action,
      token: asString(d.token),
      token_hash: asString(d.token_hash),
      token_new: asString(d.token_new),
      token_hash_new: asString(d.token_hash_new),
      redirect_to: asString(d.redirect_to),
      site_url: asString(d.site_url),
    },
  };
}

function verifyUrl(base: string, event: Event, hash: string): string {
  const url = new URL("/auth/v1/verify", base);
  url.searchParams.set("token", hash);
  url.searchParams.set("type", event.email_data.email_action_type);
  url.searchParams.set(
    "redirect_to",
    event.email_data.redirect_to || event.email_data.site_url || base,
  );
  return url.toString();
}

async function send(
  to: string,
  event: Event,
  config: { apiKey: string; from: string; base: string },
  hash?: string,
  token?: string,
): Promise<void> {
  const template = templates[event.email_data.email_action_type];
  const link = template.mode === "link" && hash ? verifyUrl(config.base, event, hash) : "";
  const code = template.mode === "code" ? token || event.email_data.token_new || "" : "";
  if ((template.mode === "link" && !link) || (template.mode === "code" && !code)) {
    throw new Error("Email action is missing its confirmation token");
  }

  const text = [template.message, link || code].filter(Boolean).join("\n\n");
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#172033"><h1>${escapeHtml(template.heading)}</h1><p>${escapeHtml(template.message)}</p>${link ? `<p><a href="${escapeHtml(link)}">${escapeHtml(template.button || "Continue")}</a></p>` : ""}${code ? `<p style="font-size:24px;font-weight:bold">${escapeHtml(code)}</p>` : ""}<p>If you did not request this, you can ignore this email.</p></div>`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${config.apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: `Taskora <${config.from}>`,
      to: [to],
      subject: template.subject,
      text,
      html,
    }),
  });
  if (!response.ok) throw new Error(`Resend returned HTTP ${response.status}`);
}

const json = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

Deno.serve(async (request) => {
  if (request.method !== "POST") return json(405, "Method not allowed");

  const secret = Deno.env.get("SEND_EMAIL_HOOK_SECRET");
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("TASKORA_FROM_EMAIL");
  const base = Deno.env.get("SUPABASE_URL");
  if (!secret || !apiKey || !from || !base) {
    console.error("Send Email Hook secrets are not fully configured");
    return json(500, "Email delivery is not configured");
  }
  const match = /^v1,whsec_(.+)$/.exec(secret);
  if (!match) return json(500, "Email hook secret has an invalid format");

  let event: Event;
  try {
    const body = await request.text();
    const verified = new Webhook(match[1]).verify(body, Object.fromEntries(request.headers));
    event = parseEvent(verified);
  } catch {
    return json(401, "Invalid Send Email Hook signature or payload");
  }

  try {
    const d = event.email_data;
    const config = { apiKey, from, base };
    if (d.email_action_type === "email_change" && d.token_hash_new && d.token_hash && d.token && d.token_new && event.user.new_email) {
      await send(event.user.email, event, config, d.token_hash_new, d.token);
      await send(event.user.new_email, event, config, d.token_hash, d.token_new);
    } else {
      const to = d.email_action_type === "email_change" ? event.user.new_email || event.user.email : event.user.email;
      await send(to, event, config, d.token_hash || d.token_hash_new, d.token || d.token_new);
    }
  } catch (error) {
    console.error("Send Email Hook delivery failed:", error instanceof Error ? error.message : "Provider request failed");
    return json(502, "Email delivery failed");
  }

  return new Response(null, { status: 200 });
});

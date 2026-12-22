# Supabase Setup

## 1. Create the project

1. Create a project at supabase.com.
2. Open **SQL Editor**.
3. Paste the contents of `schema.sql`.
4. Run the complete script.

## 2. Configure environment variables

Copy `.env.example` to `.env` and add:

```env
VITE_SUPABASE_URL=your-project-url
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Restart the Vite server after changing `.env`.

## 3. Authentication settings

In Supabase Authentication settings:

1. Enable Email/Password provider.
2. Add `http://localhost:5173/**` to redirect URLs for local development.
3. Set `https://taskora-roan-eight.vercel.app` as the Site URL and add `https://taskora-roan-eight.vercel.app/**` to redirect URLs.

## 4. Verify the setup

After running the SQL script, confirm these tables exist:

- `profiles`
- `projects`
- `project_members`
- `tasks`
- `messages`
- `notifications`
- `attachments`

Also confirm the `project-files` private Storage bucket is created and Realtime is enabled for the collaboration tables.

## 5. Send confirmation emails with an Auth Hook

The Send Email Hook sends Auth emails through the Resend API and replaces Supabase's built-in email sender. It keeps email confirmation enabled and does not use the SMTP settings.

1. Verify a sending domain in Resend and create a Resend API key.
2. Deploy the function from the project root:

   ```sh
   npx supabase functions deploy send-email --project-ref snjdapptwgckytgqxiaa
   ```

3. In Supabase **Authentication > Hooks**, prepare an HTTP **Send Email** hook with this endpoint:

   ```text
   https://snjdapptwgckytgqxiaa.supabase.co/functions/v1/send-email
   ```

   Generate its signing secret. In **Edge Functions > Secrets**, set `SEND_EMAIL_HOOK_SECRET` to that value, `RESEND_API_KEY` to the Resend key, and `TASKORA_FROM_EMAIL` to an address on the verified Resend domain. Enable the hook only after all three secrets are set.
4. Keep the Email provider and email confirmation enabled. After the hook is active, adjust **Authentication > Rate Limits > Emails sent** to the volume your app needs.

Never put the Resend API key or hook secret in frontend code, Vite environment variables, or Git.

## Security notes

- Never add the Supabase service-role key to frontend code.
- Vite environment variables are public; use only the anon/public key in the browser.
- RLS policies restrict table access.
- Project membership is checked through security-definer database functions.

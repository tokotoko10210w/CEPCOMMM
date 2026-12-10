# CEPCOM — registration website + private admin panel

A responsive Georgian-language registration site and a separate password-protected admin dashboard. The public page collects first name, last name and email. Registrations are stored in Supabase. Only the designated admin account (`cepcom00@gmail.com`) can read the list. An optional Supabase Edge Function sends a thank-you email to the registrant and a notification email to the admin.

## Files
- `index.html` — public registration page
- `admin.html` — private admin sign-in and dashboard
- `styles.css`, `app.js`, `admin.js` — design and behavior
- `config.js` — Supabase project URL and public anon/publishable key (fill these in)
- `supabase-setup.sql` — database table and row-level security policies
- `supabase/functions/send-registration-email/index.ts` — email notifications through Resend

## Important: connect the backend before publishing
GitHub Pages hosts static files only. It cannot securely store registrations or send emails on its own. Follow these steps once:

1. Create a project at https://supabase.com/.
2. In Supabase **SQL Editor**, run the complete contents of `supabase-setup.sql`.
3. In Supabase **Project Settings → API**, copy the Project URL and the anon/public (or publishable) key. Paste them into `config.js` as `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Never put a `service_role` or secret key in this file.
4. In Supabase **Authentication → Users**, create the admin user with email `cepcom00@gmail.com` and a strong password. Use this account to sign in at `admin.html`.
5. For email delivery, create a Resend account and verify a sending domain/address. Install the Supabase CLI, then from this folder run:
   - `supabase login`
   - `supabase link --project-ref YOUR_PROJECT_REF`
   - `supabase secrets set RESEND_API_KEY=re_... EMAIL_FROM='CEPCOM <verified-address@yourdomain.com>'`
   - `supabase functions deploy send-registration-email`
6. Publish the contents of this folder to the root of a GitHub repository. In GitHub **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`.
7. Test a registration with an email address you control, then sign in to `/admin.html` and verify that the record appears and both emails arrive.

## Security notes
- Public visitors can insert registrations but cannot select, update or delete records under the included Row Level Security policies.
- Only the authenticated account whose email is exactly `cepcom00@gmail.com` can read registrations.
- Do not share the admin password or any Supabase secret/service-role key.
- The email function is optional for storing registrations. If email delivery is not configured, the database insert still succeeds, but the email notifications will not be sent.
- This starter stores personal data (names and email addresses). Keep access limited, publish an appropriate privacy notice, and delete records when no longer needed.

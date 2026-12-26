# GPAT Study Studio deployment

## Keep the source private

The source files and Git history contain the original answer banks. Use a private GitHub repository. Restrict access to previous deployment URLs and any old static copies. Previously downloaded copies cannot be recalled. Keep the backup private. Check the distribution rights for the materials before selling access.

## Supabase and Google

1. Run schema.sql in the Supabase SQL editor. The two tables start empty. The service secret is used only in the Vercel function.
2. In Supabase Authentication, enable Google and disable other login providers, anonymous login and manual account linking. Allow new Google users if registration is open.
3. Create a Google OAuth web client. Register the callback URL shown by Supabase in Google's authorized redirect URIs, normally https://PROJECT_REF.supabase.co/auth/v1/callback. Enter the Google client ID and client secret in the Supabase Google provider settings. Keep the Google secret out of the frontend.
4. In Supabase URL Configuration set the Site URL to your canonical production origin. Allow the exact redirect https://YOUR_DOMAIN/api/hub?action=callback. Avoid broad wildcard redirects. Use a separate project or explicit host configuration for previews.
5. If Google consent is in testing, add the test accounts. Verify using a new Google account before launching.

See [Supabase's Google configuration guide](https://supabase.com/docs/guides/auth/social-login/auth-google).

## Vercel

Set the four server variables shown in .env.example in the Vercel project. SITE_URL is the HTTPS origin of the actual site without a path. The API rejects alternate hosts. Redirect other domains to it. Use a Supabase publishable key and secret key from the same project. Never prefix the secret with PUBLIC, VITE or NEXT_PUBLIC. Do not commit an environment file.

Deploy the project root with the Other preset and Node 22 or 24. Keep the build command and output directory from vercel.json. The build copies the static shell to public and compiles the tier-specific bundles and answer lookup tables into private-build for the API function. Never serve the repository root or private-build as static files. Keep the build and the function on the same deployment. Large model files stream through the API.

## Grant or revoke access

After first login, find the account under Authentication → Users and confirm the email. Use its UUID in the SQL editor. Replace the placeholder and choose your own expiration period. This example grants 30 days from now.

~~~sql
insert into public.gpat_access (user_id, paid_until, source)
values ('REPLACE_WITH_USER_UUID', now() + interval '30 days', 'manual')
on conflict (user_id) do update
set paid_until = excluded.paid_until, source = 'manual', payment_reference = null;
~~~

To revoke access, run the following and reload the app.

~~~sql
delete from public.gpat_access where user_id = 'REPLACE_WITH_USER_UUID';
~~~

Google accounts default to free. The server authorizes content and grading on each request. Paid content already delivered to a browser cannot be recalled. The API serves one compressed content bundle per tier, with separate image, model and grading requests. A subscriber can copy material they can read. This is a practice product. Submitted choices unlock feedback, so a user can collect answers by attempting questions. There is no proctoring. Place additional rate limits on the Vercel project if appropriate.

## Payments

The billing endpoint reports Razorpay disabled. There is no checkout, key or payment collection. A future integration should bind orders to the verified Supabase UUID, validate the price and currency on the server, verify Razorpay signatures and captured status, and process each payment idempotently using a transaction ledger before extending gpat_access. Never grant access based on a browser success flag.

## Checks

Run npm ci, npm test and npm run smoke. Smoke tests use installed Chrome with mocked API responses. The SQL tests use a local PostgreSQL engine and mock auth tables. Before production use, confirm the following on a real Vercel deployment.

- Anonymous requests to /api/hub?action=bundle return 401. Direct requests to /content.js, /pyq-data.js, /private-build/paid.json and /schema.sql should return 404.
- Google sign-in returns to the app. Check that the account email and tier are correct using the Free or Paid button. Use this button to sign out.
- free.cjs lists everything a free account receives: the GPAT 2014 paper as a full mock, the syllabus and four complete chapters, 25 drug profiles, two drug class categories, the receptor simulator, all calculators, subject weightage and a daily challenge. Edit that file and rebuild to move content between tiers. Test paid access with a separate account. Check that paid notes, large anatomy models and labs work. Revoke access and verify denial after reload.
- Submit a timed test and check that skipped questions have no revealed keys. The account has one active exam at a time, including across devices. Starting a new exam replaces the active one. The database limits start, check and submit requests to 40 combined per minute per user.
- Study progress, notes and previously seen feedback stay in browser storage scoped to the account and tier. They are not synchronized across devices. The original anonymous browser records are not imported automatically. Keep shared devices in separate browser profiles.


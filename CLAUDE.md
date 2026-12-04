# My First Claude Code App

A simple practice website built with plain HTML, CSS, and JavaScript. No frameworks, build step, or npm dependencies. It reads data from a Supabase database using the browser's built-in `fetch`.

- `index.html`: page content (heading, sentence, button, message spot, Contacts section, Add a Contact section)
- `style.css`: look and layout (pink theme), including the phone layout
- `script.js`: shows the message when the button is clicked, loads the contacts from Supabase, and handles sign-in, the Add Contact form, and Delete/Edit buttons

The owner is a beginner. Keep things simple and briefly explain each step in plain language.

## This is a live website

- **GitHub repository:** https://github.com/smailjonathanr-cmyk/my-first-claude-code-app (public, default branch `main`)
- **Vercel project:** `my-first-claude-code-app`, already connected to the GitHub repository
- Vercel **automatically deploys every push to `main`**, so anything pushed to `main` goes live on the internet.
- Do **not** create another GitHub repository or Vercel project. Do not run Vercel CLI deploy commands.

## Supabase database

- **Project:** `my-first-database-app`. The Project URL is in `script.js` (`SUPABASE_URL`).
- **Table:** `public.contacts` with columns `id`, `created_at`, `name`, `added_by` (uuid, default `auth.uid()`, foreign key to `auth.users`, `on delete set null`).
- **Constraint:** `contacts_name_length` requires 1 to 100 characters after trimming spaces, tabs and line breaks.
- The website reads names with `GET {SUPABASE_URL}/rest/v1/contacts?select=name&order=created_at.asc`, sending only the **publishable key** (`sb_publishable_...`) in the `apikey` header. That key is public by design and is already in `script.js`.
- **Security (keep it this way):**
  - Row Level Security stays **enabled** on `contacts`.
  - `anon` (visitors) has `SELECT` only. Policy "Website visitors can read contacts": `SELECT` to `anon`, `using (true)`.
  - `authenticated` (signed-in users) has table-level `SELECT`, `INSERT` and `DELETE`, plus a **column-level `UPDATE (name)`** grant. No one can update `id`, `created_at` or `added_by`. `anon` has no `INSERT`, `UPDATE` or `DELETE`. No `TRUNCATE`, `REFERENCES` or `TRIGGER` for either role.
  - Policy "Signed-in users can read contacts": `SELECT` to `authenticated`, `using (true)`.
  - Policy "Signed-in users can add contacts as themselves": `INSERT` to `authenticated`, `with check (added_by = (select auth.uid()))`.
  - Policy "Signed-in users can delete their own contacts": `DELETE` to `authenticated`, `using (added_by = (select auth.uid()))`.
  - Policy "Signed-in users can edit their own contacts": `UPDATE` to `authenticated`, `using (added_by = (select auth.uid()))` and `with check (added_by = (select auth.uid()))`.
  - All existing rows have `added_by` set (the original test rows were claimed for the owner's account).
  - **Public sign-ups are disabled** and anonymous sign-ins are off. Accounts are created only by the owner in Supabase (Authentication → Users). This is what keeps inserts from being open to the public: never re-enable sign-ups or anonymous sign-ins without changing the insert policy.
  - The table is publicly readable, so it should hold practice data only.
- **Adding contacts from the website:** the owner signs in with email + password (`POST /auth/v1/token?grant_type=password`). The returned access token is kept in memory only (a page refresh signs out) and sent as `Authorization: Bearer` on `POST /rest/v1/contacts`. Claude never types or asks for the owner's password; the owner tests sign-in themselves.
- **Deleting from the website:** when signed in, a Delete button shows next to contacts whose `added_by` matches the signed-in user's id. It asks "Are you sure?" and then sends `DELETE /rest/v1/contacts?id=eq.{id}` with the access token and `Prefer: return=representation` (an empty result means RLS refused it).
- **Editing from the website (edit in place):** for the signed-in user's own contacts, each row shows Delete then Edit on the right. Edit turns the row into a text box with Save/Cancel (Enter saves, Esc cancels). Save sends `PATCH /rest/v1/contacts?id=eq.{id}` with only `{ "name": ... }`, the access token, and `Prefer: return=representation` (an empty result means RLS refused it). On narrow screens (max-width 600px) names are left-aligned so the buttons fit.
- **Testing write rules from outside:** aim visitor DELETE/UPDATE probes at a row that doesn't exist (e.g. `id=eq.-1`). Permission is checked before rows are matched, so a refusal still proves the rule, and no real data can be lost. Never aim test deletes or updates at real rows.
- Names added in Supabase appear on the live site on the next page load. No commit or deploy is needed for data changes.
- SQL changes are made by the owner in the Supabase SQL Editor. Claude gives them the SQL and explains it.

## Publishing changes

When the owner asks to publish changes:

1. Make the edits.
2. Check the site locally (`python -m http.server 8000`, then open http://localhost:8000).
3. Commit with a clear message.
4. Push to `main` (`git push origin main`). Vercel then deploys it automatically.

Git's name and email are already set for this project only (local git config).

## Never

- Put credentials, tokens, or other secrets in this repository. It is public. This includes the Supabase secret key (`sb_secret_...`), the legacy `service_role` key, and the database password. Only the publishable key belongs in the code.
- Disable RLS, give `anon` write access, give anyone `UPDATE`/`DELETE`, or create an insert, update or delete policy that isn't limited to signed-in users acting on their own rows. Keep `UPDATE` limited to the `name` column.
- Ask for, type, or store the owner's Supabase account password.

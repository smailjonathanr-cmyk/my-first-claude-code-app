# My First Claude Code App

A simple practice website built with plain HTML, CSS, and JavaScript. No frameworks, build step, or npm dependencies. It reads data from a Supabase database using the browser's built-in `fetch`.

- `index.html`: page content (heading, sentence, button, message spot, Contacts section)
- `style.css`: look and layout (pink theme), including the phone layout
- `script.js`: shows the message when the button is clicked, and loads the contacts from Supabase

The owner is a beginner. Keep things simple and briefly explain each step in plain language.

## This is a live website

- **GitHub repository:** https://github.com/smailjonathanr-cmyk/my-first-claude-code-app (public, default branch `main`)
- **Vercel project:** `my-first-claude-code-app`, already connected to the GitHub repository
- Vercel **automatically deploys every push to `main`**, so anything pushed to `main` goes live on the internet.
- Do **not** create another GitHub repository or Vercel project. Do not run Vercel CLI deploy commands.

## Supabase database

- **Project:** `my-first-database-app`. The Project URL is in `script.js` (`SUPABASE_URL`).
- **Table:** `public.contacts` with columns `id`, `created_at`, `name`.
- The website reads names with `GET {SUPABASE_URL}/rest/v1/contacts?select=name&order=created_at.asc`, sending only the **publishable key** (`sb_publishable_...`) in the `apikey` header. That key is public by design and is already in `script.js`.
- **Security (keep it this way):**
  - Row Level Security stays **enabled** on `contacts`.
  - The `anon` role has `SELECT` only. `INSERT`, `UPDATE` and `DELETE` are revoked.
  - One RLS policy, "Website visitors can read contacts", allows `SELECT` to `anon` with `using (true)`.
  - The table is publicly readable, so it should hold practice data only.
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
- Disable RLS or give `anon` write access to the database.

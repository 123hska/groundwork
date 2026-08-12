# Going public: hosted website + installable Android app

The repository is already public (github.com/123hska/groundwork). This document is the
runbook for the two remaining pieces: a live website anyone can visit, and an APK anyone
can install. Everything is on free tiers; total cost is $0.

The split below is deliberate: the account signups need a human (email verification,
password manager), but every step after a credential exists is scriptable.

## Architecture when finished

```
Web browser ──► GitHub Pages (static Expo web export)
                     │  extra.webApiBaseUrl
Android APK ─────────┤  extra.apiBaseUrl
                     ▼
              Render (API container, free tier)
                     │  GROUNDWORK_DATABASE_URL
                     ▼
              Supabase (Postgres + PostGIS + auth, free tier)
```

## Step 1 — accounts (human, ~20 minutes total)

1. **Expo** (for the APK): create an account at https://expo.dev, then from
   `apps/mobile/` run `npx eas-cli login`.
2. **Supabase** (database + auth): create a project at https://supabase.com
   (pick a US-West region; free tier). Collect three values from Project Settings:
   - the project URL (`https://<ref>.supabase.co`)
   - the `anon` public key
   - the database connection string (URI form, "session pooler")
3. **Render** (API hosting): sign up at https://render.com — "Sign in with GitHub"
   is easiest since it can then see the repo. New → Blueprint → pick this repo;
   `render.yaml` does the rest. It will prompt for the three `sync: false`
   environment variables; they can be filled in later.

No new account is needed for the website itself — it deploys to GitHub Pages under
the existing GitHub account.

## Step 2 — data and deploy (scriptable once step 1 is done)

1. **Database**: run migrations against the Supabase connection string, then copy the
   GIS layers and reference data from the local dev database
   (`pg_dump groundwork_dev | psql <supabase-url>` with the schema already in place).
   The dev database is ~219 MB — inside Supabase's 500 MB free tier.
2. **Render env vars**: `GROUNDWORK_DATABASE_URL` = Supabase connection string;
   `GROUNDWORK_SUPABASE_URL` = project URL (turns real JWT auth on);
   `GROUNDWORK_CORS_ORIGINS` = the GitHub Pages origin.
3. **Client config** (`apps/mobile/app.json` → `expo.extra`):
   `webApiBaseUrl` and `apiBaseUrl` = the Render URL;
   `supabaseUrl` + `supabaseAnonKey` = from Supabase (activates the sign-in screen).
4. **Website**: `npx expo export --platform web`, publish `dist/` to the `gh-pages`
   branch. GitHub Pages serves project sites under `/groundwork`, so set
   `expo.experiments.baseUrl` to `"/groundwork"` for this export.
5. **APK**: `eas build --platform android --profile production` — the build runs in
   Expo's cloud (no local Android SDK needed) and returns an installable APK link to
   put on phones, in the demo video, and in the written answers.

## Honest limitations of the free stack

- **Cold starts.** Render's free tier sleeps after ~15 idle minutes; the first request
  then takes ~30–60 s. Fine for real-user traffic at our scale, but warm the server
  before recording the demo video (open the site once, wait, then record).
- **Photo storage is ephemeral on Render.** Uploaded photos land on the container
  disk and vanish on each deploy. Checklist mode, quick look, plans, rebates, and
  reports are unaffected. Fix when needed: move photo storage to Supabase Storage
  (`GROUNDWORK_SUPABASE_SERVICE_KEY` is already anticipated in `.env.example`).
- **No trained model yet.** Photo-scan inference correctly refuses with "no model
  configured" until `GROUNDWORK_DETECTOR_WEIGHTS` exists (blocked on the photo
  dataset — see SUBMISSION.md). The checklist path is the demo path until then.

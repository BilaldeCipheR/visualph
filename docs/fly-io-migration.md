# Fly.io migration

VisualPH is configured to run as a standalone Next.js container in the
`personal` Fly organization, using app `visualph-bmala` in Sydney (`syd`).

## Before the first deploy

1. Install `flyctl` and sign in with `fly auth login`.
2. Set the runtime secrets:

   ```sh
   fly secrets set \
     NEXT_PUBLIC_SUPABASE_URL="..." \
     NEXT_PUBLIC_SUPABASE_ANON_KEY="..." \
     SUPABASE_SERVICE_ROLE_KEY="..." \
     SYNC_SECRET="..." \
     PH_API_TOKEN="..."
   ```

   Never commit these values. The public Supabase URL and anon key are used by
   server-side clients too; the service role key, sync secret, and Product Hunt
   token must remain private.

3. Build and deploy. The two `NEXT_PUBLIC_*` values are public client
   configuration and must be supplied at build time; all other values are
   runtime secrets:

   ```sh
   fly deploy \
     --build-arg "NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL" \
     --build-arg "NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY"
   fly status
   fly logs
   ```

   The Fly health check uses `/api/live`, which tests that the app process is
   responding without making health depend on database freshness or screenshot
   completeness. `/api/health` remains the deeper application/data health check.

## Cutover

Verify the Fly hostname and application behavior before moving the custom
domain. Once DNS and TLS are confirmed, direct the custom domain to Fly.io.

The Fly config starts with zero machines when idle to reduce cost. The first
request may incur a cold start. Keep one machine running if that is not
acceptable. The app currently relies on the local Next.js cache, so run one
machine unless a shared cache handler is introduced.

The existing GitHub Actions workflows are intentionally unchanged and
continue to run their own sync and maintenance tasks.

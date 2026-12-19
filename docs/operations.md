# VisualPH operations

## Check whether the app is available

- Open the public site at `https://visualph.tech`.
- Check `https://visualph.tech/api/live` for process liveness. A 200 response
  means the web process is responding; it does not verify Supabase or data
  freshness.
- Check `https://visualph.tech/api/health` for Supabase reachability, sync
  freshness, and screenshot coverage. A 503 here is a signal to investigate the
  JSON response and service logs, not by itself proof that the web process is
  down.
- Render Free web services can sleep when idle and take about a minute to wake.
  For a 502 that persists after startup, check the
  [Render status page](https://status.render.com), then the service's **Events**,
  **Deploys**, and **Logs** pages in the Render dashboard.

## Diagnose a failed deploy or runtime error

1. In Render, open the `visualph` service and inspect the latest deploy logs and
   runtime logs for the first error.
2. Compare the deployed commit with the latest commit on `main`.
3. Check `/api/live` and `/api/health` separately so an application/database
   problem is not mistaken for a host startup failure.
4. If a new deploy caused the outage, use the service's **Deploys** page to
   roll back to the last successful deploy. Render's dashboard rollback
   automatically disables auto-deploys; re-enable them after the underlying
   issue is fixed.

## Check the daily data sync

In the GitHub repository, open **Actions → VisualPH daily sync**. Inspect the
failed step and its logs before retrying. The workflow sends a failure message
only when the `ALERT_WEBHOOK_URL` repository Actions secret is configured.
Keep the webhook URL in GitHub secrets, never in the repository. Verify alert
delivery using a test receiver or other controlled test; do not deliberately
break a production sync to test it.

## Review free-tier usage

Review current usage and limits in the Supabase, Render, and GitHub dashboards.
Plan allowances and alert availability can change, so do not rely on fixed
quotas documented in this repository. Configure provider-native alerts when
they are included; otherwise, record a recurring manual review. This project
does not depend on paid uptime monitoring or a paid rate-limiting service.

## Pull request checks

The **PR quality** workflow runs `npm ci`, `npm test`, `npm run lint`, and
`npm run build` for pull requests to `main` and pushes to `main`. GitHub
repository settings are separate from this workflow: a maintainer must select
the successful quality check as a required status check in branch protection
or a ruleset. Confirm the exact check name in GitHub after the first run.

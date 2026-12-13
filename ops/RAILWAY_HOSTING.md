# Railway hosting migration

Mithaq's web application is a standard Next.js Node server. Keep the existing
Supabase project for authentication, PostgreSQL, private photo storage and Edge
Functions. Do not provision a second database or copy member data just to change
the web host.

## Staging service

- Create a private Mithaq Railway project in the owner's workspace with an
  isolated staging environment. Do not reuse unrelated services.
- Source: `AnasGherfal/mithaq`, branch `release/private-beta-rc2`, pinned to a
  reviewed commit with successful CI. Disable automatic promotion to production.
- Use the repository root, Node.js 24 and the pinned pnpm version in
  `package.json`. Use Railpack; set the build command to `pnpm build` and the
  start command to `pnpm start --hostname 0.0.0.0`. Next.js reads Railway's
  `PORT` environment variable.
- Configure the deployment healthcheck path as `/api/health`, with a 300-second
  timeout. This checks startup, not ongoing service health.
- Configure the service through Railway's current service settings rather than
  adding deprecated legacy Railway configuration files.

## Environment variables

Set only reviewed staging values for the web service at both build and runtime:

| Variable                               | Staging value                                    |
| -------------------------------------- | ------------------------------------------------ |
| `APP_ENV`                              | `staging`                                        |
| `NEXT_PUBLIC_SITE_URL`                 | HTTPS staging origin assigned to this service    |
| `NEXT_PUBLIC_SUPABASE_URL`             | HTTPS URL of the existing Mithaq staging project |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Enabled staging publishable key                  |

Never add the service-role key to browser variables. Configure trusted worker
secrets and mobile EAS environment values separately. No real credentials belong
in this file or repository. The health endpoint reads the GitHub-triggered
`RAILWAY_GIT_COMMIT_SHA` and returns only a sanitized revision.

## Verification and cutover

1. Confirm backups, apply reviewed pending migrations with exact repository
   version tracking and complete the staging preflight from the release
   checklist.
2. Complete maintenance worker setup and security review before accepting
   members.
3. Ensure the staging origin is access-restricted for acceptance testing; a
   generated public URL is not itself an access control. Do not expose an
   unreviewed build or real member data.
4. Deploy the reviewed commit, confirm successful Railway deployment and check
   the health endpoint, HTTPS, security headers and localized pages. Run
   `pnpm release:verify:staging` with the exact expected revision. If staging is
   protected, run verification through an authorized test access path.
5. Review Supabase Auth redirect allowlists for the new origin; remove old
   origins only after checking that no valid client depends on them.
6. Run real-device and two-account acceptance tests using consented test
   accounts.
7. Create a separate production environment and separate production Supabase
   project only after staging passes. Follow the production release checklist.
8. Keep existing Vercel settings and DNS untouched until an approved cutover. Do
   not redirect production traffic until production verification succeeds. Keep
   the last known-good Railway deployment available for rollback.

The dedicated Railway project and staging environment now exist. Keep the
Mithaq service separate from unrelated projects and do not change billing
or delete unrelated resources as part of a release.

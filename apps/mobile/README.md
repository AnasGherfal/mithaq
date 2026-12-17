# Mithaq Mobile

Mithaq's native iOS and Android application is the primary member product.
The web application supports public information, legal/support routes, and
restricted administration. Do not treat browser screenshots as native
acceptance.

## Release source

Use `release/private-beta-rc2` as the current reviewed release-candidate branch.
The beta is Expo SDK 54 / React Native 0.81 / React 19.1. Do not switch to
historical preview or foundation branches for release work.

## Local development

From the repository root, use Node.js 24 and the pinned root pnpm version.
Install root dependencies and start the local Supabase stack if needed.

```sh
pnpm install --frozen-lockfile
pnpm db:start
cd apps/mobile
npm install --legacy-peer-deps --no-package-lock
```

Copy `.env.example` to `.env` and set the local Supabase URL and publishable key.
Never put a service-role key or server secret in an `EXPO_PUBLIC_*` variable.
For a physical phone using a local backend, use the development machine's LAN
IP instead of localhost. Do not use local HTTP addresses in release builds.

```sh
npm run check
npx expo-doctor@latest
npx expo start --clear
```

Expo Go is useful only for development preview. It does not validate signed
standalone behavior, production splash, native push delivery, Face ID, or store
acceptance.

## Installable beta

The owner must link the actual Mithaq Expo project and configure signing
credentials. Never invent a project ID or reuse one from another app.

From `apps/mobile`, authenticate with the intended Expo account and run
`eas init` using the EAS CLI. Review the resulting project ID in `app.json`.
Configure the EAS preview environment with the staging project's
`EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
The staging web password is server-only and must never be included in a native
binary.

From the repository root run `pnpm release:native:check` and verify the complete
CI and hosted staging readiness gates before distributing builds.

The build profiles have distinct purposes:

| Profile     | Purpose                               | EAS environment |
| ----------- | ------------------------------------- | --------------- |
| development | Internal development client           | development     |
| preview     | Internal APK / registered iOS devices | preview         |
| store-beta  | TestFlight / Google Play testing      | preview         |
| production  | Public store release                  | production      |

After credentials and staging readiness have been verified, use the following
commands from `apps/mobile` for the approved beta:

```sh
eas build --platform android --profile preview
eas build --platform ios --profile store-beta
eas build --platform android --profile store-beta
```

The first command produces the internal Android build; the other two prepare
store-distribution builds that still target staging. Submission to store test
tracks requires owner-authorized Apple/Google credentials. Never promote the
staging binaries to public release. Use a separately verified production
build for launch.

Follow [the release checklist](../../ops/RELEASE_CHECKLIST.md),
[store submission checklist](../../ops/STORE_SUBMISSION_CHECKLIST.md), and
[private beta acceptance plan](../../docs/private-beta-acceptance.md).

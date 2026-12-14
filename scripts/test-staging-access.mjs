import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { verifyStagingAccess } from "./verify-hosted-release.mjs";

const baseUrl = "http://127.0.0.1:3100";
const password = "local-ci-staging-password-fixture-only";

async function withStagingServer(stagingPassword, check) {
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3100",
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        APP_ENV: "staging",
        MITHAQ_STAGING_PASSWORD: stagingPassword,
      },
    },
  );
  const stopped = new Promise((resolve) => server.once("close", resolve));
  try {
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt += 1) {
      if (server.exitCode !== null)
        throw new Error("Staging server exited before readiness");
      try {
        const response = await fetch(new URL("/api/health", baseUrl), {
          redirect: "error",
          signal: AbortSignal.timeout(1000),
        });
        const payload = await response.json();
        if (response.ok && payload.release?.tier === "staging") {
          ready = true;
          break;
        }
      } catch {
        // The server may still be starting.
      }
      await delay(500);
    }
    if (!ready) throw new Error("Staging health endpoint did not become ready");
    await check();
  } finally {
    server.kill("SIGTERM");
    await stopped;
  }
}

await withStagingServer("", async () => {
  const response = await fetch(new URL("/ar", baseUrl), { redirect: "error" });
  if (response.status !== 503)
    throw new Error("Staging without a password must fail closed");
  await response.body?.cancel();
});

await withStagingServer(password, async () => {
  await verifyStagingAccess({ baseUrl, password });
});

console.log("Running staging access boundary verified");

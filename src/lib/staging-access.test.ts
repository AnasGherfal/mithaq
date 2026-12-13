import { describe, expect, it } from "vitest";
import { stagingAccessStatus } from "./staging-access";

const password = "fixture-only-password-for-staging-tests";
const authorization = `Basic ${Buffer.from(`mithaq:${password}`).toString("base64")}`;

describe("staging access boundary", () => {
  it.each(["local", "preview", "production"])(
    "does not alter the %s tier",
    (tier) => {
      expect(
        stagingAccessStatus({
          tier,
          pathname: "/ar",
          authorization: null,
          password: undefined,
        }),
      ).toBe(200);
    },
  );

  it("fails closed when the staging password is not configured", () => {
    for (const value of [undefined, "", "short"]) {
      expect(
        stagingAccessStatus({
          tier: "staging",
          pathname: "/ar",
          authorization,
          password: value,
        }),
      ).toBe(503);
    }
  });

  it.each([
    "/ar",
    "/api/private",
    "/_next/data/test/ar.json",
    "/serwist/sw.js",
  ])("requires valid staging credentials on %s", (pathname) => {
    const input = { tier: "staging", pathname, password };
    expect(stagingAccessStatus({ ...input, authorization: null })).toBe(401);
    expect(stagingAccessStatus({ ...input, authorization: "Basic YTpi" })).toBe(
      401,
    );
    expect(stagingAccessStatus({ ...input, authorization })).toBe(200);
  });

  it("exempts only the exact health endpoint", () => {
    const input = {
      tier: "staging",
      authorization: null,
      password: undefined,
    };

    expect(stagingAccessStatus({ ...input, pathname: "/api/health" })).toBe(
      200,
    );
    expect(
      stagingAccessStatus({ ...input, pathname: "/api/health/private" }),
    ).toBe(503);
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import packageJson from "../../package.json";
import {
  getReleaseMetadata,
  sanitizeReleaseRevision,
} from "@/lib/release-metadata";

describe("release metadata", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the Railway deployment commit without exposing other metadata", () => {
    vi.stubEnv("RAILWAY_GIT_COMMIT_SHA", "1234567890abcdef");
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "abcdef1234567890");

    expect(getReleaseMetadata().revision).toBe("1234567890ab");
    expect(getReleaseMetadata({ revision: "abcdef1" }).revision).toBe(
      "abcdef1",
    );
  });

  it("keeps only allowlisted deployment tiers", () => {
    expect(
      getReleaseMetadata({
        version: packageJson.version,
        tier: "staging",
        revision: "abcdef1234567890",
      }),
    ).toMatchObject({
      version: packageJson.version,
      tier: "staging",
      revision: "abcdef123456",
    });

    expect(
      getReleaseMetadata({
        version: packageJson.version,
        tier: "secret-project",
        revision: "abcdef1",
      }).tier,
    ).toBe("unknown");
  });

  it("rejects revisions that are not commit-like hashes", () => {
    expect(sanitizeReleaseRevision("abcdef1234567890")).toBe("abcdef123456");
    expect(sanitizeReleaseRevision(" deploy-token ")).toBe("unknown");
    expect(sanitizeReleaseRevision(undefined)).toBe("unknown");
  });
});

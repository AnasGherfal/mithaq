import { describe, expect, it } from "vitest";
import { settleConversationRequest } from "../../apps/mobile/src/lib/conversation-request";

describe("mobile conversation request recovery", () => {
  it("preserves successful RPC responses", async () => {
    const value = { data: ["message"], error: null };
    await expect(
      settleConversationRequest(() => Promise.resolve(value)),
    ).resolves.toEqual({ ok: true, value });
  });

  it("preserves returned RPC errors for caller-specific handling", async () => {
    const value = { data: null, error: { message: "rate limit" } };
    await expect(
      settleConversationRequest(() => Promise.resolve(value)),
    ).resolves.toEqual({ ok: true, value });
  });

  it("normalizes rejected transport requests without exposing error details", async () => {
    await expect(
      settleConversationRequest(() => Promise.reject(new Error("offline"))),
    ).resolves.toEqual({ ok: false });
  });

  it("normalizes synchronous request failures", async () => {
    await expect(
      settleConversationRequest(() => {
        throw new Error("request initialization failed");
      }),
    ).resolves.toEqual({ ok: false });
  });
});

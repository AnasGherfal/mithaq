import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import * as ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";

type SettleConversationRequest = <T>(
  request: () => PromiseLike<T>,
) => Promise<{ ok: true; value: T } | { ok: false }>;

let settleConversationRequest: SettleConversationRequest;
let isConversationAccessDenied: (
  error: { code?: string; message?: string } | null | undefined,
) => boolean;

beforeAll(async () => {
  const sourcePath = resolve(
    process.cwd(),
    "apps/mobile/src/lib/conversation-request.ts",
  );
  const source = await readFile(sourcePath, "utf8");
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: sourcePath,
  }).outputText;
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(output).toString("base64")}`;
  const loaded = (await import(moduleUrl)) as {
    settleConversationRequest: SettleConversationRequest;
    isConversationAccessDenied: typeof isConversationAccessDenied;
  };
  settleConversationRequest = loaded.settleConversationRequest;
  isConversationAccessDenied = loaded.isConversationAccessDenied;
});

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

describe("mobile conversation access loss", () => {
  it.each([
    { message: "conversation unavailable" },
    { message: "authentication required" },
    { message: "introduction unavailable" },
    { message: "introduction preview unavailable" },
    { code: "42501" },
    { code: "PGRST301" },
    { code: "PGRST303" },
  ])("recognizes confirmed access loss: %j", (error) => {
    expect(isConversationAccessDenied(error)).toBe(true);
  });

  it.each([
    null,
    undefined,
    { message: "Failed to fetch" },
    { message: "message rate limit reached" },
    { message: "message idempotency conflict" },
    { code: "57014", message: "statement timeout" },
  ])("preserves retryable or unrelated errors: %j", (error) => {
    expect(isConversationAccessDenied(error)).toBe(false);
  });
});

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import * as ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";

type SettleConversationRequest = <T>(
  request: () => PromiseLike<T>,
) => Promise<{ ok: true; value: T } | { ok: false }>;

let settleConversationRequest: SettleConversationRequest;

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
  };
  settleConversationRequest = loaded.settleConversationRequest;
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

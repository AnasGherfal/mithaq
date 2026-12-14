import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import * as ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";

let normalizeLibyanMobile: (value: string) => string | null;
let normalizeVerificationCode: (value: string) => string;

beforeAll(async () => {
  const sourcePath = resolve(
    process.cwd(),
    "apps/mobile/src/lib/phone-input.ts",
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
    normalizeLibyanMobile: typeof normalizeLibyanMobile;
    normalizeVerificationCode: typeof normalizeVerificationCode;
  };
  normalizeLibyanMobile = loaded.normalizeLibyanMobile;
  normalizeVerificationCode = loaded.normalizeVerificationCode;
});

describe("mobile localized phone input", () => {
  it.each([
    "912345678",
    "0912345678",
    "+218 91 234 5678",
    "00218-91-234-5678",
    "218912345678",
    "٩١٢٣٤٥٦٧٨",
    "۰۹۱۲۳۴۵۶۷۸",
    "+٢١٨ (٩١) ٢٣٤-٥٦٧٨",
  ])("normalizes %s to the Libyan local number", (value) => {
    expect(normalizeLibyanMobile(value)).toBe("912345678");
  });

  it.each([
    "",
    "91234567",
    "9123456789",
    "+447912345678",
    "912345678 ext 1",
    "812345678",
  ])("rejects invalid or ambiguous input %s", (value) => {
    expect(normalizeLibyanMobile(value)).toBeNull();
  });

  it.each(["123456", "١٢٣٤٥٦", "۱۲۳۴۵۶", "١٢٣ ٤٥٦"])(
    "normalizes verification code %s",
    (value) => {
      expect(normalizeVerificationCode(value)).toBe("123456");
    },
  );
});

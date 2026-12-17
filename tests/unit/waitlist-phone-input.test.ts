import { describe, expect, it } from "vitest";
import {
  normalizeWaitlistCode,
  normalizeWaitlistPhone,
} from "@/features/waitlist/phone-input";

describe("waitlist phone input", () => {
  it.each([
    ["912345678", "+218912345678"],
    ["0912345678", "+218912345678"],
    ["٠٩١٢٣٤٥٦٧٨", "+218912345678"],
    ["+٢١٨ ٩١ ٢٣٤ ٥٦٧٨", "+218912345678"],
    ["00218 (91) 234-5678", "+218912345678"],
    ["+44 7700 900123", "+447700900123"],
    ["0044 7700 900123", "+447700900123"],
  ])("normalizes %s", (input, expected) => {
    expect(normalizeWaitlistPhone(input)).toBe(expected);
  });

  it.each([
    "",
    "+2189123",
    "9123456789",
    "+218812345678",
    "+44abc",
    "+440000000000000000",
  ])("rejects malformed number %s", (input) => {
    expect(normalizeWaitlistPhone(input)).toBeNull();
  });

  it.each(["123456", "١٢٣٤٥٦", "۱۲۳۴۵۶", "١٢٣ ٤٥٦"])(
    "normalizes verification code %s",
    (input) => {
      expect(normalizeWaitlistCode(input)).toBe("123456");
    },
  );
});

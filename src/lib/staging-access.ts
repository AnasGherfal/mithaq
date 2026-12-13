import { createHash, timingSafeEqual } from "node:crypto";

const minimumPasswordLength = 32;

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function stagingAccessStatus({
  tier,
  pathname,
  authorization,
  password,
}: {
  tier: string | undefined;
  pathname: string;
  authorization: string | null;
  password: string | undefined;
}): 200 | 401 | 503 {
  if (tier !== "staging" || pathname === "/api/health") {
    return 200;
  }

  if (!password || password.length < minimumPasswordLength) {
    return 503;
  }

  const expected = Buffer.from(`mithaq:${password}`, "utf8").toString("base64");
  const supplied = authorization?.match(/^Basic ([A-Za-z0-9+/=]+)$/i)?.[1];

  if (!supplied || !timingSafeEqual(digest(supplied), digest(expected))) {
    return 401;
  }

  return 200;
}

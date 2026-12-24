import "server-only";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";

export function getClientIpHash(
  request: Request,
): string {
  const secret = process.env.RATE_LIMIT_SECRET;

  if (!secret) {
    throw new Error("Rate limiting is not configured");
  }

  let ip: string;

  if (process.env.VERCEL === "1") {
    ip =
      request.headers.get("x-vercel-forwarded-for") ??
      "";
  } else if (process.env.NODE_ENV === "development") {
    ip = "127.0.0.1";
  } else {
    throw new Error(
      "Trusted client IP configuration is unavailable",
    );
  }

  ip = ip.trim();

  if (!isIP(ip)) {
    throw new Error("Invalid client IP");
  }

  return createHmac("sha256", secret)
    .update(ip)
    .digest("hex");
}
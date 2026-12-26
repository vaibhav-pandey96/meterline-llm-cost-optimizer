import "server-only";

import { getClientIpHash } from "@/lib/ai/security";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type RateLimitScope = "leads" | "reports";

export async function checkWriteRateLimit(
  request: Request,
  scope: RateLimitScope,
): Promise<boolean> {
  const ipHash = getClientIpHash(request);

  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase.rpc(
    "check_write_rate_limit",
    {
      p_scope: scope,
      p_ip_hash: ipHash,
    },
  );

  if (error) {
   console.error("Rate limit check failed:", {
  code: error.code,
  message: error.message,
  details: error.details,
});

    throw new Error("Rate limiting unavailable");
  }

  if (typeof data !== "boolean") {
    throw new Error("Invalid rate limit response");
  }

  return data;
}
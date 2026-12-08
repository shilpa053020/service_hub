import "server-only";
import { TooManyRequestsError } from "./errors";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

const globalForRateLimit = globalThis as unknown as {
  rateLimitStore?: Map<string, RateLimitEntry>;
};

const store = globalForRateLimit.rateLimitStore ?? new Map<string, RateLimitEntry>();
if (process.env.NODE_ENV !== "production") {
  globalForRateLimit.rateLimitStore = store;
}

/**
 * In-memory fixed-window rate limiter to protect auth endpoints against abuse.
 * Note: For multi-instance deployments, swap backing store to Redis/Upstash.
 */
export function enforceRateLimit({
  key,
  limit,
  windowMs,
}: RateLimitOptions): void {
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= limit) {
    throw new TooManyRequestsError(
      "Too many attempts. Please wait a moment before trying again."
    );
  }

  existing.count += 1;
}

export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

import { RateLimiterMemory } from "rate-limiter-flexible";

const globalLimiter = globalThis as unknown as { bookingLimiter?: RateLimiterMemory };
const limiter = globalLimiter.bookingLimiter ?? new RateLimiterMemory({ points: 8, duration: 600 });
if (process.env.NODE_ENV !== "production") globalLimiter.bookingLimiter = limiter;

export async function allowBookingRequest(key: string) {
  try {
    await limiter.consume(key || "unknown");
    return true;
  } catch {
    return false;
  }
}

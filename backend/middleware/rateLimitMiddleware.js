import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const userRequestWindows = new Map();

export function createTryOnRateLimiter(maxPerHour = env.vtonRateLimitPerHour) {
  const windowMs = 60 * 60 * 1000;

  return (req, res, next) => {
    const key = String(req.user?._id || req.ip || 'anonymous');
    const now = Date.now();
    const timestamps = (userRequestWindows.get(key) || []).filter((ts) => now - ts < windowMs);

    const remaining = Math.max(0, maxPerHour - timestamps.length);
    const resetAtSeconds = timestamps.length
      ? Math.ceil((timestamps[0] + windowMs) / 1000)
      : Math.ceil((now + windowMs) / 1000);

    res.setHeader('X-RateLimit-Limit', String(maxPerHour));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, remaining - 1)));
    res.setHeader('X-RateLimit-Reset', String(resetAtSeconds));

    if (timestamps.length >= maxPerHour) {
      const retryAfterSec = Math.max(1, Math.ceil((timestamps[0] + windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return next(
        new ApiError(
          429,
          `API try-on rate limit reached (${maxPerHour} requests/hour). Please try again in ${Math.ceil(
            retryAfterSec / 60
          )} minute(s).`,
          { code: 'USER_RATE_LIMIT_EXCEEDED', retryAfterSeconds: retryAfterSec }
        )
      );
    }

    timestamps.push(now);
    userRequestWindows.set(key, timestamps);
    return next();
  };
}

export function resetRateLimitsForTest() {
  userRequestWindows.clear();
}

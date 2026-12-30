import { Throttle, ThrottlerOptions } from '@nestjs/throttler';

interface TrackedRequest {
  ip?: string;
  headers?: { authorization?: string };
}

const MINUTE = 60_000;

const getAddress = ({ ip }: TrackedRequest) => ip ?? 'unknown';

/**
 * The signed-in user, or the internet address without one. The token is not
 * checked here: a made-up user still counts for the limit per address.
 */
function getUserOrAddress(request: TrackedRequest) {
  const payload = request.headers?.authorization?.split('.')[1];
  if (payload) {
    try {
      const { sub } = JSON.parse(
        Buffer.from(payload, 'base64url').toString(),
      ) as { sub?: unknown };
      if (typeof sub === 'string') return `user-${sub}`;
    } catch {
      // Not a token, and the guard will refuse it
    }
  }
  return getAddress(request);
}

/** Both apply. People on the same Wi-Fi share an address, so that one is high. */
export const REQUEST_LIMITS: ThrottlerOptions[] = [
  // For each kind of request
  {
    name: 'default',
    ttl: MINUTE,
    limit: 120,
    getTracker: getUserOrAddress,
  },
  // For all requests together
  {
    name: 'address',
    ttl: MINUTE,
    limit: 3000,
    getTracker: getAddress,
    generateKey: (_context, address) => `address-${address}`,
  },
];

/** For passwords and invite links, so nobody can try thousands of them */
export const LimitAttempts = () =>
  Throttle({
    default: { ttl: MINUTE, limit: 20, getTracker: getAddress },
  });

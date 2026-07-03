type RateLimitBucket = {
	count: number;
	resetAt: number;
};

const buckets = new Map<string, RateLimitBucket>();

/** Best-effort in-memory rate limit (per server instance). */
export function checkRateLimit(
	key: string,
	{ limit, windowMs }: { limit: number; windowMs: number },
): { allowed: boolean; retryAfterSec: number } {
	const now = Date.now();
	const existing = buckets.get(key);

	if (!existing || now >= existing.resetAt) {
		buckets.set(key, { count: 1, resetAt: now + windowMs });
		return { allowed: true, retryAfterSec: 0 };
	}

	if (existing.count >= limit) {
		return {
			allowed: false,
			retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
		};
	}

	existing.count += 1;
	return { allowed: true, retryAfterSec: 0 };
}

export function clientIpFromRequest(request: Request): string {
	const forwarded = request.headers.get('x-forwarded-for');
	if (forwarded) {
		return forwarded.split(',')[0]?.trim() || 'unknown';
	}
	return request.headers.get('x-real-ip')?.trim() || 'unknown';
}

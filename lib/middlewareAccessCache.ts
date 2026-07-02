/** Short-lived access cache to avoid DB lookups on every navigation (middleware). */

import type { NextResponse } from 'next/server';
import type { ResponseCookies } from 'next/dist/compiled/@edge-runtime/cookies';

export const ACCESS_CACHE_COOKIE = 'krona_access_ctx';
export const PROFILE_COMPLETE_COOKIE = 'krona_profile_complete';

/** Cache TTL for subscription/access flags (ms). */
export const ACCESS_CACHE_TTL_MS = 2 * 60 * 1000;

export const ACCESS_CACHE_MAX_AGE_SEC = Math.ceil(ACCESS_CACHE_TTL_MS / 1000);

export type AccessCacheFlags = {
	hasAccess: boolean;
	isAdmin: boolean;
	profileComplete: boolean;
};

export function accessCacheCookieOptions() {
	return {
		httpOnly: true,
		sameSite: 'lax' as const,
		path: '/',
		maxAge: ACCESS_CACHE_MAX_AGE_SEC,
	};
}

export function buildAccessCacheValue(
	userId: string,
	flags: AccessCacheFlags,
): string {
	return encodeAccessCache({ uid: userId, ...flags });
}

export function applyAccessCacheCookie(
	cookies: Pick<ResponseCookies, 'set'>,
	userId: string,
	flags: AccessCacheFlags,
) {
	cookies.set(
		ACCESS_CACHE_COOKIE,
		buildAccessCacheValue(userId, flags),
		accessCacheCookieOptions(),
	);
}

export function applyAccessCacheToResponse(
	response: NextResponse,
	userId: string,
	flags: AccessCacheFlags,
) {
	applyAccessCacheCookie(response.cookies, userId, flags);
}

export type AccessCachePayload = {
	uid: string;
	hasAccess: boolean;
	isAdmin: boolean;
	profileComplete: boolean;
	exp: number;
};

export function encodeAccessCache(payload: Omit<AccessCachePayload, 'exp'>): string {
	const value: AccessCachePayload = {
		...payload,
		exp: Date.now() + ACCESS_CACHE_TTL_MS,
	};
	return Buffer.from(JSON.stringify(value)).toString('base64url');
}

export function decodeAccessCache(raw: string | undefined | null): AccessCachePayload | null {
	if (!raw) return null;
	try {
		const parsed = JSON.parse(
			Buffer.from(raw, 'base64url').toString('utf8'),
		) as AccessCachePayload;
		if (
			!parsed ||
			typeof parsed.uid !== 'string' ||
			typeof parsed.hasAccess !== 'boolean' ||
			typeof parsed.isAdmin !== 'boolean' ||
			typeof parsed.profileComplete !== 'boolean' ||
			typeof parsed.exp !== 'number'
		) {
			return null;
		}
		if (parsed.exp < Date.now()) return null;
		return parsed;
	} catch {
		return null;
	}
}

export function readProfileCompleteCookie(
	raw: string | undefined | null,
	userId: string,
): boolean {
	if (!raw) return false;
	const [uid, flag] = raw.split(':');
	return uid === userId && flag === '1';
}

export function encodeProfileCompleteCookie(userId: string): string {
	return `${userId}:1`;
}

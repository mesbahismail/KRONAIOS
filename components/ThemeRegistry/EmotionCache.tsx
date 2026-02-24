'use client';
import * as React from 'react';
import { CacheProvider } from '@emotion/react';
import createCache from '@emotion/cache';

export default function NextAppDirEmotionCacheProvider({
	children,
	options,
}: {
	children: React.ReactNode;
	options?: { key?: string };
}) {
	const cache = React.useMemo(
		() => createCache({ key: options?.key || 'css' }),
		[options?.key],
	);
	return <CacheProvider value={cache}>{children}</CacheProvider>;
}

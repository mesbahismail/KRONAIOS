'use client';

import React from 'react';
import { PomodoroProvider } from '@/components/PomodoroContext';

export function Providers({ children }: { children: React.ReactNode }) {
	// Don't duplicate timer logic here. Just provide the context.
	return <PomodoroProvider>{children}</PomodoroProvider>;
}

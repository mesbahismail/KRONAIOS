'use client';

import type { ReactNode } from 'react';
import { PomodoroProvider } from '@/components/PomodoroContext';
import { VacationModeProvider } from '@/components/VacationModeContext';
import { AiChatProvider } from '@/components/ai/AiChatProvider';
import AiHintsAlerts from '@/components/ai/AiHintsAlerts';
import MotivationalWins from '@/components/MotivationalWins';
import DocumentTitleTimer from '@/components/DocumentTitleTimer';
import NotificationAlerts from '@/components/NotificationAlerts';
import KronaThemeSync from '@/components/KronaThemeSync';
import { ChallengesSyncProvider } from '@/components/challenges/ChallengesSyncContext';
import { AppRuntimeActiveProvider } from '@/app/AppRuntimeActiveContext';

/**
 * Authenticated app runtime. Always wraps `children` in the same provider
 * tree so enabling the runtime never remounts the page. Side-effect hosts
 * and provider work stay gated on `active`.
 */
export default function AppRuntimeProviders({
	active,
	children,
}: {
	active: boolean;
	children: ReactNode;
}) {
	return (
		<AppRuntimeActiveProvider active={active}>
			<VacationModeProvider>
				<PomodoroProvider>
					{active ? <DocumentTitleTimer /> : null}
					{active ? <KronaThemeSync /> : null}
					<ChallengesSyncProvider>
						<AiChatProvider>
							{active ? <NotificationAlerts /> : null}
							{children}
							{active ? <AiHintsAlerts /> : null}
							{active ? <MotivationalWins /> : null}
						</AiChatProvider>
					</ChallengesSyncProvider>
				</PomodoroProvider>
			</VacationModeProvider>
		</AppRuntimeActiveProvider>
	);
}

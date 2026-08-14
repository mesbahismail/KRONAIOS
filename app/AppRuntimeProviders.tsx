'use client';

import { PomodoroProvider } from '@/components/PomodoroContext';
import { VacationModeProvider } from '@/components/VacationModeContext';
import { AiChatProvider } from '@/components/ai/AiChatProvider';
import AiHintsAlerts from '@/components/ai/AiHintsAlerts';
import MotivationalWins from '@/components/MotivationalWins';
import DocumentTitleTimer from '@/components/DocumentTitleTimer';
import NotificationAlerts from '@/components/NotificationAlerts';
import KronaThemeSync from '@/components/KronaThemeSync';
import { ChallengesSyncProvider } from '@/components/challenges/ChallengesSyncContext';

/**
 * Authenticated app runtime. Kept in its own client chunk so public marketing
 * and auth pages do not download or initialize timers, AI, and data sync.
 */
export default function AppRuntimeProviders({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<VacationModeProvider>
			<PomodoroProvider>
				<DocumentTitleTimer />
				<KronaThemeSync />
				<ChallengesSyncProvider>
					<AiChatProvider>
						<NotificationAlerts />
						{children}
						<AiHintsAlerts />
						<MotivationalWins />
					</AiChatProvider>
				</ChallengesSyncProvider>
			</PomodoroProvider>
		</VacationModeProvider>
	);
}

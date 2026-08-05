'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { PomodoroProvider } from '@/components/PomodoroContext';
import { VacationModeProvider } from '@/components/VacationModeContext';
import { AiChatProvider } from '@/components/ai/AiChatProvider';
import AiHintsAlerts from '@/components/ai/AiHintsAlerts';
import AiWakeWordListener from '@/components/ai/AiWakeWordListener';
import MotivationalWins from '@/components/MotivationalWins';
import DocumentTitleTimer from '@/components/DocumentTitleTimer';
import NotificationAlerts from '@/components/NotificationAlerts';
import ThemeRegistry from '@/components/ThemeRegistry/ThemeRegistry';
import KronaThemeSync from '@/components/KronaThemeSync';
import { ChallengesSyncProvider } from '@/components/challenges/ChallengesSyncContext';

const queryClient = new QueryClient();

export default function Providers({ children }: { children: React.ReactNode }) {
	return (
		<QueryClientProvider client={queryClient}>
			<VacationModeProvider>
				<PomodoroProvider>
					<DocumentTitleTimer />
					<NotificationAlerts />
					<ThemeRegistry options={{ key: 'joy' }}>
						<KronaThemeSync />
						<ChallengesSyncProvider>
							<AiChatProvider>
								{children}
								<AiHintsAlerts />
								<AiWakeWordListener />
								<MotivationalWins />
							</AiChatProvider>
						</ChallengesSyncProvider>
					</ThemeRegistry>
				</PomodoroProvider>
				<Toaster
					position="bottom-center"
					reverseOrder={false}
					gutter={8}
					containerStyle={{
						left: 0,
						right: 0,
						width: '100vw',
						maxWidth: '100vw',
					}}
					toastOptions={{
						duration: 5000,
						style: {
							background: 'var(--krona-dropdown-bg)',
							border: '1px solid var(--krona-surface-border)',
							color: 'var(--krona-text, #fff)',
							backdropFilter: 'blur(32px) saturate(200%)',
							WebkitBackdropFilter: 'blur(32px) saturate(200%)',
							boxShadow: '0 12px 40px rgba(0, 0, 0, 0.18)',
							borderRadius: '16px',
							padding: '12px 16px',
							fontSize: '14px',
							fontFamily: 'Poppins, sans-serif',
						},
					}}
				/>
			</VacationModeProvider>
		</QueryClientProvider>
	);
}

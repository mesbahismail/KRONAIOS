'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { PomodoroProvider } from '@/components/PomodoroContext';
import ThemeRegistry from '@/components/ThemeRegistry/ThemeRegistry';
import KronaThemeSync from '@/components/KronaThemeSync';

const queryClient = new QueryClient();

export default function Providers({ children }: { children: React.ReactNode }) {
	return (
		<QueryClientProvider client={queryClient}>
			<PomodoroProvider>
				<ThemeRegistry options={{ key: 'joy' }}>
					<KronaThemeSync />
					{children}
				</ThemeRegistry>
				<Toaster
					position="top-center"
					reverseOrder={false}
					gutter={8}
					containerClassName=""
					containerStyle={{}}
					toastOptions={{
						duration: 3000,
						position: 'bottom-center',
						style: {
							background: '#363636',
							color: '#fff',
						},
					}}
				/>
			</PomodoroProvider>
		</QueryClientProvider>
	);
}

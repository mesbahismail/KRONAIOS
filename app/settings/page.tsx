'use client';

import * as React from 'react';
import { Suspense, useEffect } from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import List from '@mui/joy/List';
import ListItem from '@mui/joy/ListItem';
import ListItemButton from '@mui/joy/ListItemButton';
import ListItemDecorator from '@mui/joy/ListItemDecorator';
import ListItemContent from '@mui/joy/ListItemContent';
import Sheet from '@mui/joy/Sheet';
import IconButton from '@mui/joy/IconButton';
import Input from '@mui/joy/Input';
import Divider from '@mui/joy/Divider';
import Modal from '@mui/joy/Modal';
import KronaSwitch from '@/components/krona/KronaSwitch';
import ModalDialog from '@mui/joy/ModalDialog';

import {
	SettingsPageSkeleton,
	SubscriptionPanelSkeleton,
} from '@/components/krona/KronaPageSkeletons';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import {
	hydratePomodoroPreferencesFromDb,
	persistPomodoroPreferences,
	readPomodoroPreferences,
} from '@/lib/pomodoroPreferences';
import {
	hydrateNotificationPreferencesFromDb,
	persistNotificationPreferences,
	readNotificationPreferences,
} from '@/lib/notificationPreferences';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';
import { passwordPageHref } from '@/lib/kronaNestedNav';
import {
	playTimerPeriodBell,
	primeTimerAlertAudio,
} from '@/lib/timerAlertSound';
import {
	playNotificationSoundPreview,
	primeNotificationAudio,
} from '@/lib/notificationSound';
import {
	kronaModalCloseButtonSx,
	kronaModalDialogSx,
	kronaPrimaryButtonSx,
	kronaSecondaryButtonSx,
	kronaSettingsInputSx,
	kronaSettingsNavListSx,
	kronaSettingsPanelSx,
	kronaSettingsTabButtonSx,
	SETTINGS_PAGE_MAX_WIDTH,
} from '@/lib/kronaStyles';
import { createClient } from '@/utils/supabase/client';
import NextLink from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
	loadPersonalProfile,
	savePersonalProfile,
} from '@/lib/userAppSettings';
import {
	showKronaError,
	showKronaSuccess,
	showKronaToast,
} from '@/lib/kronaToast';
import SubscriptionPanel from '@/components/account/SubscriptionPanel';
import { CreditCard, User, X, Bell, Clock3 } from 'lucide-react';

// Rename the MUI theme constant to avoid conflict
const joyTheme = extendTheme({
	colorSchemes: {
		light: {
			palette: {
				primary: {
					50: '#f0f4ff',
					100: '#e0e9ff',
					200: '#c7d7fe',
					300: '#a5b8fc',
					400: '#8491f8',
					500: '#495DFD',
					600: '#495DFD',
					700: '#4338ca',
					800: '#3730a3',
					900: '#312e81',
				},
			},
		},
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

const SETTINGS_TABS = [
	{
		label: 'Notifications',
		mobileLabel: 'Notifications',
		icon: <Bell size={18} />,
	},
	{
		label: 'My Subscription',
		mobileLabel: 'Subscription',
		icon: <CreditCard size={18} />,
	},
	{
		label: 'Account Settings',
		mobileLabel: 'Account',
		icon: <User size={18} />,
	},
	{ label: 'Timer', mobileLabel: 'Timer', icon: <Clock3 size={18} /> },
];

const SETTINGS_TIMER_TAB_INDEX = 3;
const SETTINGS_ACCOUNT_TAB_INDEX = 2;

const SETTINGS_TAB_QUERY_PARAMS = [
	'notifications',
	'subscription',
	'account',
	'timer',
] as const;

function settingsTabIndexFromQuery(tabParam: string | null): number | null {
	if (!tabParam) return null;
	if (tabParam === 'notifications') return 0;
	if (tabParam === 'subscription' || tabParam === 'plans') return 1;
	if (tabParam === 'account' || tabParam === 'profile')
		return SETTINGS_ACCOUNT_TAB_INDEX;
	if (tabParam === 'timer') return SETTINGS_TIMER_TAB_INDEX;
	return null;
}

type AccountBaseline = { name: string; email: string };
type AccountUnsavedAction = 'tab' | 'leave' | 'signout';

function SettingsField({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
			<Typography
				level="body-sm"
				sx={{ color: 'var(--krona-text-muted)', fontWeight: 500 }}
			>
				{label}
			</Typography>
			{children}
		</Box>
	);
}

function OpenSettingsTabFromQuery({
	applyTabFromUrlRef,
}: {
	applyTabFromUrlRef: React.MutableRefObject<(n: number) => void>;
}) {
	const searchParams = useSearchParams();
	useEffect(() => {
		const idx = settingsTabIndexFromQuery(searchParams.get('tab'));
		if (idx != null) {
			applyTabFromUrlRef.current(idx);
		}
	}, [searchParams, applyTabFromUrlRef]);
	return null;
}

export default function App() {
	const router = useRouter();
	const [tab, setTab] = React.useState(0);
	const [name, setName] = React.useState('John Doe');
	const [email, setEmail] = React.useState('john@example.com');
	const [background, setBackground] = React.useState('default');
	const [colorMode, setColorMode] = React.useState<'light' | 'dark'>('light'); // Rename from theme to colorMode
	const { durations, setDurations } = usePomodoroTimer();

	// Notification settings
	// Notification preferences (moved to tab 0)
	const [allowAllNotifications, setAllowAllNotifications] =
		React.useState(true);
	const [allowSound, setAllowSound] = React.useState(true);
	const [notifyTimer, setNotifyTimer] = React.useState(true);
	const [notifyReminders, setNotifyReminders] = React.useState(true);
	const [notifyRoutine, setNotifyRoutine] = React.useState(true);
	const [notifyDeadlines, setNotifyDeadlines] = React.useState(true);
	const [notifyTaskComplete, setNotifyTaskComplete] = React.useState(true);
	const [workMinutes, setWorkMinutes] = React.useState(durations.workMinutes);
	const [shortBreakMinutes, setShortBreakMinutes] = React.useState(
		durations.breakMinutes,
	);
	const [longBreakMinutes, setLongBreakMinutes] = React.useState(
		durations.longBreakMinutes,
	);
	const [timerSaved, setTimerSaved] = React.useState(false);
	const [autoAdvance, setAutoAdvance] = React.useState(true);
	const [accountSaving, setAccountSaving] = React.useState(false);
	const [accountLoaded, setAccountLoaded] = React.useState(false);
	const [accountBaseline, setAccountBaseline] = React.useState<AccountBaseline>(
		{
			name: '',
			email: '',
		},
	);
	const [unsavedModalOpen, setUnsavedModalOpen] = React.useState(false);
	const [unsavedAction, setUnsavedAction] =
		React.useState<AccountUnsavedAction>('tab');
	const [pendingTab, setPendingTab] = React.useState<number | null>(null);
	const accountDirtyToastShownRef = React.useRef(false);

	React.useEffect(() => {
		void (async () => {
			try {
				const supabase = createClient();
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user) return;

				await hydratePomodoroPreferencesFromDb();
				await hydrateNotificationPreferencesFromDb();
				const prefs = readPomodoroPreferences();
				setAllowSound(prefs.allowSound);
				setNotifyTimer(prefs.notifyTimer);
				setAutoAdvance(prefs.autoAdvance);

				const notifPrefs = readNotificationPreferences();
				setAllowAllNotifications(notifPrefs.allowAll);
				setNotifyReminders(notifPrefs.notifyReminders);
				setNotifyRoutine(notifPrefs.notifyRoutine);
				setNotifyDeadlines(notifPrefs.notifyDeadlines);
				setNotifyTaskComplete(notifPrefs.notifyTaskComplete);

				const profile = await loadPersonalProfile(user.id);
				let loadedName = '';
				let loadedEmail = user.email || '';
				if (profile) {
					const full = `${profile.first_name} ${profile.last_name}`.trim();
					loadedName = full || user.email?.split('@')[0] || '';
					loadedEmail = profile.email_address || user.email || '';
				} else {
					loadedName =
						(typeof user.user_metadata?.full_name === 'string' &&
							user.user_metadata.full_name) ||
						user.email?.split('@')[0] ||
						'';
				}
				setName(loadedName);
				setEmail(loadedEmail);
				setAccountBaseline({ name: loadedName, email: loadedEmail });
				accountDirtyToastShownRef.current = false;
			} catch {
				/* ignore */
			} finally {
				setAccountLoaded(true);
			}
		})();
	}, []);

	const persistNotificationSettings = React.useCallback(
		(patch: {
			allowAll?: boolean;
			notifyReminders?: boolean;
			notifyRoutine?: boolean;
			notifyDeadlines?: boolean;
			notifyTaskComplete?: boolean;
		}) => {
			persistNotificationPreferences(patch);
		},
		[],
	);

	const handleSaveAccount = async () => {
		setAccountSaving(true);
		try {
			const supabase = createClient();
			const {
				data: { user },
			} = await supabase.auth.getUser();
			if (!user) {
				showKronaError('You must be signed in to save account settings.');
				return;
			}

			const parts = name.trim().split(/\s+/);
			const firstName = parts[0] || '';
			const lastName = parts.slice(1).join(' ') || '';

			const saved = await savePersonalProfile(user.id, {
				firstName,
				lastName,
				email,
			});
			if (!saved) {
				showKronaError('Could not save profile. Please try again.');
				return;
			}

			if (email.trim() && email.trim() !== user.email) {
				const { error } = await supabase.auth.updateUser({
					email: email.trim(),
				});
				if (error) {
					showKronaError(error.message);
					return;
				}
			}

			const savedName = name.trim();
			const savedEmail = email.trim();
			setAccountBaseline({ name: savedName, email: savedEmail });
			accountDirtyToastShownRef.current = false;
			showKronaSuccess('Account settings saved.');
		} finally {
			setAccountSaving(false);
		}
	};

	const accountDirty = React.useMemo(() => {
		if (!accountLoaded) return false;
		return (
			name.trim() !== accountBaseline.name.trim() ||
			email.trim() !== accountBaseline.email.trim()
		);
	}, [accountLoaded, name, email, accountBaseline]);

	const resetAccountForm = React.useCallback(() => {
		setName(accountBaseline.name);
		setEmail(accountBaseline.email);
		accountDirtyToastShownRef.current = false;
	}, [accountBaseline]);

	React.useEffect(() => {
		if (!accountDirty) {
			accountDirtyToastShownRef.current = false;
			return;
		}
		if (accountDirtyToastShownRef.current) return;
		accountDirtyToastShownRef.current = true;
		showKronaToast('You have unsaved account changes.');
	}, [accountDirty]);

	React.useEffect(() => {
		const onBeforeUnload = (event: BeforeUnloadEvent) => {
			if (!accountDirty) return;
			event.preventDefault();
			event.returnValue = '';
		};
		window.addEventListener('beforeunload', onBeforeUnload);
		return () => window.removeEventListener('beforeunload', onBeforeUnload);
	}, [accountDirty]);

	const applyTabChange = React.useCallback(
		(nextTab: number) => {
			setTab(nextTab);
			const param = SETTINGS_TAB_QUERY_PARAMS[nextTab];
			if (param) {
				router.replace(`/settings?tab=${param}`, { scroll: false });
			}
		},
		[router],
	);

	const applyTabFromUrlRef = React.useRef(applyTabChange);
	applyTabFromUrlRef.current = applyTabChange;

	const requestTabChange = React.useCallback(
		(nextTab: number) => {
			if (
				tab === SETTINGS_ACCOUNT_TAB_INDEX &&
				accountDirty &&
				nextTab !== SETTINGS_ACCOUNT_TAB_INDEX
			) {
				setUnsavedAction('tab');
				setPendingTab(nextTab);
				setUnsavedModalOpen(true);
				return;
			}
			applyTabChange(nextTab);
		},
		[tab, accountDirty, applyTabChange],
	);

	const requestLeaveSettings = React.useCallback(() => {
		if (tab === SETTINGS_ACCOUNT_TAB_INDEX && accountDirty) {
			setUnsavedAction('leave');
			setPendingTab(null);
			setUnsavedModalOpen(true);
			return;
		}
		router.push('/');
	}, [tab, accountDirty, router]);

	const requestSignOut = () => {
		if (accountDirty) {
			setUnsavedAction('signout');
			setPendingTab(null);
			setUnsavedModalOpen(true);
			return;
		}
		void (async () => {
			try {
				const supabase = createClient();
				await supabase.auth.signOut();
				router.push('/login');
			} catch {
				/* ignore */
			}
		})();
	};

	const confirmDiscardAccountChanges = () => {
		setUnsavedModalOpen(false);
		resetAccountForm();

		if (unsavedAction === 'tab' && pendingTab != null) {
			applyTabChange(pendingTab);
			setPendingTab(null);
			return;
		}

		if (unsavedAction === 'leave') {
			router.push('/');
			return;
		}

		if (unsavedAction === 'signout') {
			void (async () => {
				try {
					const supabase = createClient();
					await supabase.auth.signOut();
					router.push('/login');
				} catch {
					/* ignore */
				}
			})();
		}
	};

	React.useEffect(() => {
		setWorkMinutes(durations.workMinutes);
		setShortBreakMinutes(durations.breakMinutes);
		setLongBreakMinutes(durations.longBreakMinutes);
	}, [
		durations.workMinutes,
		durations.breakMinutes,
		durations.longBreakMinutes,
	]);

	const handleSaveTimerSettings = () => {
		setDurations({
			workMinutes: Math.max(1, Number(workMinutes) || 1),
			breakMinutes: Math.max(1, Number(shortBreakMinutes) || 1),
			longBreakMinutes: Math.max(1, Number(longBreakMinutes) || 1),
		});
		persistPomodoroPreferences({ autoAdvance });
		setTimerSaved(true);
		window.setTimeout(() => setTimerSaved(false), 1500);
	};

	const handleAllowSoundChange = (checked: boolean) => {
		setAllowSound(checked);
		persistPomodoroPreferences({ allowSound: checked });
	};

	const handleNotifyTimerChange = (checked: boolean) => {
		setNotifyTimer(checked);
		persistPomodoroPreferences({ notifyTimer: checked });
	};

	const handleAutoAdvanceChange = (checked: boolean) => {
		setAutoAdvance(checked);
		persistPomodoroPreferences({ autoAdvance: checked });
	};

	const handleAllowAllNotificationsChange = (checked: boolean) => {
		setAllowAllNotifications(checked);
		persistNotificationSettings({ allowAll: checked });
	};

	const handleNotifyRemindersChange = (checked: boolean) => {
		setNotifyReminders(checked);
		persistNotificationSettings({ notifyReminders: checked });
	};

	const handleNotifyRoutineChange = (checked: boolean) => {
		setNotifyRoutine(checked);
		persistNotificationSettings({ notifyRoutine: checked });
	};

	const handleNotifyDeadlinesChange = (checked: boolean) => {
		setNotifyDeadlines(checked);
		persistNotificationSettings({ notifyDeadlines: checked });
	};

	const handleNotifyTaskCompleteChange = (checked: boolean) => {
		setNotifyTaskComplete(checked);
		persistNotificationSettings({ notifyTaskComplete: checked });
	};

	const handleToggle = (
		setter: React.Dispatch<React.SetStateAction<boolean>>,
	) => setter((v) => !v);

	const backgrounds = [
		{ id: 'default', name: 'Default', preview: '/backgrounds/default.jpg' },
		{
			id: 'gradient1',
			name: 'Purple Gradient',
			preview: '/backgrounds/gradient1.jpg',
		},
		{
			id: 'gradient2',
			name: 'Blue Gradient',
			preview: '/backgrounds/gradient2.jpg',
		},
		{ id: 'space', name: 'Space', preview: '/backgrounds/space.jpg' },
		{ id: 'minimal', name: 'Minimal', preview: '/backgrounds/minimal.jpg' },
	];

	// Removed: old notificationOptions in favor of explicit toggles above

	return (
		<CssVarsProvider theme={joyTheme} defaultMode={colorMode}>
			<CssBaseline />
			<Suspense fallback={null}>
				<OpenSettingsTabFromQuery applyTabFromUrlRef={applyTabFromUrlRef} />
			</Suspense>
			<Box
				sx={{
					display: 'flex',
					minHeight: '100vh',
					bgcolor: 'transparent',
					position: 'relative',
					overflow: 'hidden',
				}}
			>
				{/* Background */}
				<Background />

				{/* Main Content */}
				<Box
					className="krona-main-content"
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						position: 'relative',
						zIndex: 1,
					}}
				>
					{/* Top Bar */}
					<Top title="Settings" onBack={requestLeaveSettings} />

					{/* Settings Section */}
					<Box
						sx={{
							flex: 1,
							display: 'flex',
							justifyContent: 'center',
							width: '100%',
							px: { xs: 2, md: 3 },
							py: { xs: 2, md: 3 },
						}}
					>
						{!accountLoaded ? (
							<SettingsPageSkeleton />
						) : (
							<Box
								sx={{
									display: 'flex',
									flexDirection: { xs: 'column', md: 'row' },
									width: '100%',
									maxWidth: SETTINGS_PAGE_MAX_WIDTH,
									alignItems: { xs: 'stretch', md: 'stretch' },
									gap: { xs: 2, md: 3 },
								}}
							>
								{/* Menu */}
								<Sheet
									sx={{
										width: { xs: '100%', md: 240 },
										minWidth: { md: 220 },
										maxWidth: { md: 280 },
										flexShrink: 0,
										alignSelf: 'stretch',
										p: 0,
										bgcolor: 'transparent',
										border: 'none',
										boxShadow: 'none',
										display: 'flex',
										flexDirection: 'column',
									}}
								>
									<List sx={kronaSettingsNavListSx}>
										{SETTINGS_TABS.map((tabItem, idx) => (
											<ListItem
												key={tabItem.label}
												sx={{
													p: 0,
													borderRadius: '999px',
													overflow: 'hidden',
													flex: { xs: '1 1 25%', md: 'unset' },
													width: { xs: '25%', md: 'auto' },
													maxWidth: { xs: '25%', md: 'none' },
													minWidth: 0,
													alignSelf: { xs: 'stretch', md: 'flex-start' },
												}}
											>
												<ListItemButton
													selected={tab === idx}
													onClick={() => requestTabChange(idx)}
													sx={{
														...kronaSettingsTabButtonSx(tab === idx),
														fontSize: {
															xs: 10,
															md: 'calc(var(--krona-control-font-size) * 1.1)',
														},
														'--ListItemButton-radius': '999px',
													}}
												>
													<ListItemDecorator>{tabItem.icon}</ListItemDecorator>
													<ListItemContent>
														<Box
															component="span"
															sx={{ display: { xs: 'none', md: 'inline' } }}
														>
															{tabItem.label}
														</Box>
														<Box
															component="span"
															sx={{ display: { xs: 'inline', md: 'none' } }}
														>
															{tabItem.mobileLabel}
														</Box>
													</ListItemContent>
												</ListItemButton>
											</ListItem>
										))}
									</List>
								</Sheet>

								{/* Settings Content */}
								<Sheet
									sx={{
										...kronaSettingsPanelSx,
										flex: 1,
										minWidth: 0,
										width: '100%',
										p: { xs: 2, md: 4 },
										display: 'flex',
										flexDirection: 'column',
										gap: 3,
										alignSelf: 'stretch',
									}}
								>
									{/* Notifications Settings (first tab) */}
									{tab === 0 && (
										<>
											<Typography
												level="h4"
												sx={{ mb: 2, color: 'var(--krona-text)' }}
											>
												Notification Settings
											</Typography>

											{/* Allow Notifications */}
											<Box
												sx={{
													p: 2,
													bgcolor: 'var(--krona-accent-16)',
													borderRadius: '20px',
													border: '1px solid var(--krona-accent-28)',
													display: 'flex',
													justifyContent: 'space-between',
													alignItems: 'center',
												}}
											>
												<Box>
													<Typography
														level="body-md"
														sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
													>
														Allow Notifications
													</Typography>
													<Typography
														level="body-sm"
														sx={{ color: 'var(--krona-text-muted)' }}
													>
														Enable or disable all notifications at once
													</Typography>
												</Box>
												<KronaSwitch
													checked={allowAllNotifications}
													onChange={handleAllowAllNotificationsChange}
												/>
											</Box>

											<Divider sx={{ my: 1 }} />

											{/* Toggles */}
											<Box
												sx={{
													display: 'flex',
													flexDirection: 'column',
													gap: 2,
												}}
											>
												{[
													{
														label: 'Allow Sound',
														desc: 'Play notification chimes and timer bells',
														value: allowSound,
														onToggle: () => handleAllowSoundChange(!allowSound),
													},
													{
														label: 'Timer Alerts',
														desc: 'Play a bell when a work or rest period finishes',
														value: notifyTimer,
														onToggle: () =>
															handleNotifyTimerChange(!notifyTimer),
													},
													{
														label: 'Reminders',
														desc: 'Chime when a reminder becomes due',
														value: notifyReminders,
														onToggle: () =>
															handleNotifyRemindersChange(!notifyReminders),
													},
													{
														label: 'Routine',
														desc: 'Chime when a routine block starts',
														value: notifyRoutine,
														onToggle: () =>
															handleNotifyRoutineChange(!notifyRoutine),
													},
													{
														label: 'Deadlines',
														desc: 'Chime when a task deadline is due',
														value: notifyDeadlines,
														onToggle: () =>
															handleNotifyDeadlinesChange(!notifyDeadlines),
													},
													{
														label: 'Task completion',
														desc: 'Chime when you check a task as done',
														value: notifyTaskComplete,
														onToggle: () =>
															handleNotifyTaskCompleteChange(
																!notifyTaskComplete,
															),
													},
												].map((row) => (
													<Box
														key={row.label}
														sx={{
															p: 2,
															bgcolor: 'rgba(255,255,255,0.04)',
															borderRadius: '20px',
															border: '1px solid rgba(255,255,255,0.1)',
															display: 'flex',
															justifyContent: 'space-between',
															alignItems: 'center',
															opacity: allowAllNotifications ? 1 : 0.5,
															pointerEvents: allowAllNotifications
																? 'auto'
																: 'none',
														}}
													>
														<Box>
															<Typography
																level="body-md"
																sx={{
																	color: 'var(--krona-text)',
																	fontWeight: 600,
																	mb: 0.5,
																}}
															>
																{row.label}
															</Typography>
															<Typography
																level="body-sm"
																sx={{ color: 'var(--krona-text-muted)' }}
															>
																{row.desc}
															</Typography>
														</Box>
														<KronaSwitch
															checked={row.value}
															onChange={() => row.onToggle()}
															disabled={!allowAllNotifications}
														/>
													</Box>
												))}
											</Box>
											<Button
												variant="outlined"
												onClick={() => {
													primeNotificationAudio();
													playNotificationSoundPreview();
												}}
												sx={{
													mt: 2,
													alignSelf: 'flex-start',
													borderRadius: '999px',
													color: 'var(--krona-text)',
													border: '1px solid var(--krona-surface-border)',
													'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
												}}
											>
												Test notification sound
											</Button>
										</>
									)}

									{/* Notifications Tab (disabled - moved to first tab) */}
									{tab === -1 && (
										<>
											<Typography
												level="h4"
												sx={{ mb: 2, color: 'var(--krona-text)' }}
											>
												Notifications
											</Typography>

											{/* Allow All Toggle */}
											<Box
												sx={{
													p: 2,
													bgcolor: 'var(--krona-accent-16)',
													borderRadius: '20px', // Fully round
													border: '1px solid var(--krona-accent-28)',
													display: 'flex',
													justifyContent: 'space-between',
													alignItems: 'center',
												}}
											>
												<Box>
													<Typography
														level="body-md"
														sx={{ color: 'var(--krona-text)', fontWeight: 600 }}
													>
														Allow All Notifications
													</Typography>
													<Typography
														level="body-sm"
														sx={{ color: 'var(--krona-text-muted)' }}
													>
														Enable or disable all notifications at once
													</Typography>
												</Box>
												<KronaSwitch
													checked={allowAllNotifications}
													onChange={handleAllowAllNotificationsChange}
												/>
											</Box>

											<Divider sx={{ my: 1 }} />

											{/* Disabled old Notifications content */}
											<Box />
										</>
									)}

									{/* My Subscription Tab */}
									{tab === 1 && (
										<Suspense fallback={<SubscriptionPanelSkeleton />}>
											<SubscriptionPanel />
										</Suspense>
									)}
									{/* Account Tab */}
									{tab === 2 && (
										<>
											<Typography
												level="h4"
												sx={{ mb: 2, color: 'var(--krona-text)' }}
											>
												Account Settings
											</Typography>
											<Box
												sx={{
													display: 'flex',
													flexDirection: 'column',
													gap: 1.5,
													maxWidth: 340,
												}}
											>
												<SettingsField label="Name">
													<Input
														placeholder={kronaPlaceholders.settings.name}
														value={name}
														onChange={(e) => setName(e.target.value)}
														sx={{
															...kronaSettingsInputSx,
															color: 'var(--krona-text)',
															'& input': { color: 'var(--krona-text)' },
														}}
													/>
												</SettingsField>
												<SettingsField label="Email">
													<Input
														placeholder={kronaPlaceholders.settings.email}
														value={email}
														onChange={(e) => setEmail(e.target.value)}
														sx={{
															...kronaSettingsInputSx,
															color: 'var(--krona-text)',
															'& input': { color: 'var(--krona-text)' },
														}}
													/>
												</SettingsField>
												<Box
													sx={{
														display: 'flex',
														flexDirection: 'column',
														gap: 0.5,
													}}
												>
													<Typography
														level="body-sm"
														sx={{
															color: 'var(--krona-text-muted)',
															fontWeight: 500,
														}}
													>
														Password
													</Typography>
													<Typography
														level="body-sm"
														sx={{ color: 'var(--krona-text-muted)', mb: 0.5 }}
													>
														Update your password on a separate secure page.
													</Typography>
													<Button
														component={NextLink}
														href={passwordPageHref()}
														sx={{
															...kronaSecondaryButtonSx,
															alignSelf: 'flex-start',
														}}
													>
														Change password
													</Button>
												</Box>
												<Button
													variant="solid"
													loading={accountSaving}
													disabled={!accountLoaded}
													onClick={() => void handleSaveAccount()}
													sx={{ ...kronaPrimaryButtonSx, mt: 1 }}
												>
													Save Changes
												</Button>

												<Button
													variant="plain"
													color="neutral"
													onClick={requestSignOut}
													sx={{
														mt: 0.5,
														borderRadius: '999px',
														color: 'var(--krona-text)',
														border: '1px solid var(--krona-surface-border)',
														'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
													}}
												>
													Sign out
												</Button>
											</Box>
										</>
									)}

									{/* Timer Tab */}
									{tab === 3 && (
										<>
											<Typography
												level="h4"
												sx={{ mb: 2, color: 'var(--krona-text)' }}
											>
												Timer Settings
											</Typography>
											<Box
												sx={{
													display: 'flex',
													flexDirection: 'column',
													gap: 1.5,
													maxWidth: 360,
												}}
											>
												<SettingsField label="Work (minutes)">
													<Input
														type="number"
														placeholder={kronaPlaceholders.settings.workMinutes}
														value={workMinutes}
														onChange={(e) =>
															setWorkMinutes(Number(e.target.value))
														}
														slotProps={{ input: { min: 1 } }}
														sx={{
															...kronaSettingsInputSx,
															color: 'var(--krona-text)',
															'& input': { color: 'var(--krona-text)' },
														}}
													/>
												</SettingsField>
												<SettingsField label="Short break (minutes)">
													<Input
														type="number"
														placeholder={
															kronaPlaceholders.settings.shortBreakMinutes
														}
														value={shortBreakMinutes}
														onChange={(e) =>
															setShortBreakMinutes(Number(e.target.value))
														}
														slotProps={{ input: { min: 1 } }}
														sx={{
															...kronaSettingsInputSx,
															color: 'var(--krona-text)',
															'& input': { color: 'var(--krona-text)' },
														}}
													/>
												</SettingsField>
												<SettingsField label="Long break (minutes)">
													<Input
														type="number"
														placeholder={
															kronaPlaceholders.settings.longBreakMinutes
														}
														value={longBreakMinutes}
														onChange={(e) =>
															setLongBreakMinutes(Number(e.target.value))
														}
														slotProps={{ input: { min: 1 } }}
														sx={{
															...kronaSettingsInputSx,
															color: 'var(--krona-text)',
															'& input': { color: 'var(--krona-text)' },
														}}
													/>
												</SettingsField>
												<Box
													sx={{
														p: 2,
														bgcolor: 'rgba(255,255,255,0.04)',
														borderRadius: '20px',
														border: '1px solid rgba(255,255,255,0.1)',
														display: 'flex',
														justifyContent: 'space-between',
														alignItems: 'center',
														gap: 2,
													}}
												>
													<Box sx={{ minWidth: 0 }}>
														<Typography
															level="title-sm"
															sx={{
																color: 'var(--krona-text)',
																fontWeight: 600,
															}}
														>
															Auto-start next period
														</Typography>
														<Typography
															level="body-sm"
															sx={{ color: 'var(--krona-text-muted)', mt: 0.5 }}
														>
															When off, a bell rings at the end of work or rest
															and you press play to begin the next period.
														</Typography>
													</Box>
													<KronaSwitch
														checked={autoAdvance}
														onChange={handleAutoAdvanceChange}
													/>
												</Box>
												<Button
													variant="outlined"
													onClick={() => {
														primeTimerAlertAudio();
														playTimerPeriodBell();
													}}
													sx={{
														alignSelf: 'flex-start',
														borderRadius: '999px',
														color: 'var(--krona-text)',
														border: '1px solid var(--krona-surface-border)',
														'&:hover': { bgcolor: 'var(--krona-secondary-bg)' },
													}}
												>
													Test bell sound
												</Button>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 1.5,
														mt: 0.5,
													}}
												>
													<Button
														variant="solid"
														onClick={handleSaveTimerSettings}
														sx={kronaPrimaryButtonSx}
													>
														Save Timer
													</Button>
													{timerSaved && (
														<Typography
															level="body-sm"
															sx={{ color: 'rgba(134, 239, 172, 0.95)' }}
														>
															Saved
														</Typography>
													)}
												</Box>
											</Box>
										</>
									)}
								</Sheet>
							</Box>
						)}
					</Box>

					<Modal
						open={unsavedModalOpen}
						onClose={() => setUnsavedModalOpen(false)}
					>
						<ModalDialog
							sx={{
								...kronaModalDialogSx,
								position: 'relative',
								px: { xs: '20px', sm: '24px' },
								py: '18px',
							}}
						>
							<IconButton
								size="sm"
								aria-label="Close"
								onClick={() => setUnsavedModalOpen(false)}
								sx={kronaModalCloseButtonSx}
							>
								<X size={18} />
							</IconButton>
							<Typography
								level="h4"
								sx={{ mb: 0.5, pr: 4, color: 'var(--krona-text)' }}
							>
								Unsaved changes
							</Typography>
							<Typography
								level="body-sm"
								sx={{ mb: 2, color: 'var(--krona-text-muted)' }}
							>
								Leaving without saving will discard your account changes.
							</Typography>
							<Box sx={{ display: 'flex', gap: 1 }}>
								<Button
									variant="outlined"
									onClick={() => setUnsavedModalOpen(false)}
									sx={{ ...kronaSecondaryButtonSx, flex: 1 }}
								>
									Keep editing
								</Button>
								<Button
									onClick={confirmDiscardAccountChanges}
									sx={{ ...kronaPrimaryButtonSx, flex: 1 }}
								>
									Leave without saving
								</Button>
							</Box>
						</ModalDialog>
					</Modal>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}

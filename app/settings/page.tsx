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
import Avatar from '@mui/joy/Avatar';
import Chip from '@mui/joy/Chip';
import Sheet from '@mui/joy/Sheet';
import IconButton from '@mui/joy/IconButton';
import ToggleButtonGroup from '@mui/joy/ToggleButtonGroup';
import Input from '@mui/joy/Input';
import Card from '@mui/joy/Card';
import CardContent from '@mui/joy/CardContent';
import Switch from '@mui/joy/Switch';
import Divider from '@mui/joy/Divider';

import Top from '@/components/Top';
import Background from '@/components/Background';
import { usePomodoroTimer } from '@/components/PomodoroContext';
import {
	persistPomodoroPreferences,
	readPomodoroPreferences,
} from '@/lib/pomodoroPreferences';
import { playTimerPeriodBell, primeTimerAlertAudio } from '@/lib/timerAlertSound';
import {
	kronaPrimaryButtonSx,
	kronaSettingsInputSx,
	kronaSettingsNavListSx,
	kronaSettingsPanelSx,
	kronaSettingsTabButtonSx,
} from '@/lib/kronaStyles';
import { createClient } from '@/utils/supabase/client';
import { useRouter, useSearchParams } from 'next/navigation';
import {
	loadPersonalProfile,
	savePersonalProfile,
	loadUserAppSettings,
	saveUserAppSettings,
} from '@/lib/userAppSettings';
import { hydratePomodoroPreferencesFromDb } from '@/lib/pomodoroPreferences';
import { showKronaError, showKronaSuccess } from '@/lib/kronaToast';
import {
	Sun,
	MoonIcon,
	Settings as SettingsIcon,
	CreditCard,
	User,
	Check,
	X,
	Crown,
	Zap,
	Bell,
	Clock3,
	Palette,
} from 'lucide-react';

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
					500: '#6366f1',
					600: '#534FFF',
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
	{ label: 'Notifications', icon: <Bell size={18} /> },
	{ label: 'My Subscription', icon: <CreditCard size={18} /> },
	{ label: 'Account Settings', icon: <User size={18} /> },
	{ label: 'Timer', icon: <Clock3 size={18} /> },
];

const SETTINGS_TIMER_TAB_INDEX = 3;
const SETTINGS_ACCOUNT_TAB_INDEX = 2;

function SettingsField({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
			<Typography level="body-sm" sx={{ color: 'var(--krona-text-muted)', fontWeight: 500 }}>
				{label}
			</Typography>
			{children}
		</Box>
	);
}

function OpenSettingsTabFromQuery({ setTab }: { setTab: (n: number) => void }) {
	const searchParams = useSearchParams();
	useEffect(() => {
		const tabParam = searchParams.get('tab');
		if (tabParam === 'timer') {
			setTab(SETTINGS_TIMER_TAB_INDEX);
		} else if (tabParam === 'account' || tabParam === 'profile') {
			setTab(SETTINGS_ACCOUNT_TAB_INDEX);
		} else if (tabParam === 'subscription' || tabParam === 'plans') {
			setTab(1);
		}
	}, [searchParams, setTab]);
	return null;
}

// Mock user data - Replace with actual user context/API
const currentUser = {
	plan: 'free', // "free" or "premium"
	billingCycle: 'monthly', // "monthly" or "yearly"
};

const plans = {
	free: {
		name: 'Free',
		price: { monthly: 0, yearly: 0 },
		icon: <Zap size={24} />,
		color: '#94a3b8',
		features: [
			{ name: 'Basic timer tracking', included: true },
			{ name: 'Up to 3 projects', included: true },
			{ name: 'Basic analytics', included: true },
			{ name: 'Unlimited projects', included: false },
			{ name: 'Advanced analytics', included: false },
			{ name: 'Invoice generation', included: false },
			{ name: 'Financial tracking', included: false },
			{ name: 'Priority support', included: false },
		],
	},
	premium: {
		name: 'Premium',
		price: { monthly: 6, yearly: 60 },
		icon: <Crown size={24} />,
		color: '#6366f1',
		features: [
			{ name: 'Basic timer tracking', included: true },
			{ name: 'Unlimited projects', included: true },
			{ name: 'Advanced analytics & insights', included: true },
			{ name: 'Invoice generation & management', included: true },
			{ name: 'Financial tracking & reports', included: true },
			{ name: 'Custom routines & templates', included: true },
			{ name: 'Priority customer support', included: true },
			{ name: 'Custom branding options', included: true },
			{ name: 'Export data (CSV, PDF)', included: true },
		],
	},
};

export default function App() {
	const router = useRouter();
	const [tab, setTab] = React.useState(0);
	const [name, setName] = React.useState('John Doe');
	const [email, setEmail] = React.useState('john@example.com');
	const [password, setPassword] = React.useState('');
	const [background, setBackground] = React.useState('default');
	const [colorMode, setColorMode] = React.useState<'light' | 'dark'>('light'); // Rename from theme to colorMode
	const [billingCycle, setBillingCycle] = React.useState<'monthly' | 'yearly'>(
		currentUser.billingCycle as 'monthly' | 'yearly',
	);
	const [currentPlan, setCurrentPlan] = React.useState(currentUser.plan);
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

	React.useEffect(() => {
		void (async () => {
			try {
				const supabase = createClient();
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user) return;

				await hydratePomodoroPreferencesFromDb();
				const prefs = readPomodoroPreferences();
				setAllowSound(prefs.allowSound);
				setNotifyTimer(prefs.notifyTimer);
				setAutoAdvance(prefs.autoAdvance);

				const profile = await loadPersonalProfile(user.id);
				if (profile) {
					const full = `${profile.first_name} ${profile.last_name}`.trim();
					setName(full || user.email?.split('@')[0] || '');
					setEmail(profile.email_address || user.email || '');
				} else {
					setName(
						(typeof user.user_metadata?.full_name === 'string' &&
							user.user_metadata.full_name) ||
							user.email?.split('@')[0] ||
							'',
					);
					setEmail(user.email || '');
				}

				const settings = await loadUserAppSettings(user.id);
				if (settings.notifications) {
					const n = settings.notifications;
					if (n.allowAll != null) setAllowAllNotifications(n.allowAll);
					if (n.notifyReminders != null) setNotifyReminders(n.notifyReminders);
					if (n.notifyRoutine != null) setNotifyRoutine(n.notifyRoutine);
					if (n.notifyDeadlines != null) setNotifyDeadlines(n.notifyDeadlines);
				}
			} catch {
				/* ignore */
			} finally {
				setAccountLoaded(true);
			}
		})();
	}, []);

	const persistNotificationSettings = React.useCallback(
		async (patch: {
			allowAll?: boolean;
			notifyReminders?: boolean;
			notifyRoutine?: boolean;
			notifyDeadlines?: boolean;
		}) => {
			try {
				const supabase = createClient();
				const {
					data: { user },
				} = await supabase.auth.getUser();
				if (!user) return;
				await saveUserAppSettings(
					user.id,
					{ notifications: patch },
					user.email,
				);
			} catch {
				/* ignore */
			}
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

			if (password.trim()) {
				const { error } = await supabase.auth.updateUser({
					password: password.trim(),
				});
				if (error) {
					showKronaError(error.message);
					return;
				}
				setPassword('');
			}

			if (email.trim() && email.trim() !== user.email) {
				const { error } = await supabase.auth.updateUser({ email: email.trim() });
				if (error) {
					showKronaError(error.message);
					return;
				}
			}

			showKronaSuccess('Account settings saved.');
		} finally {
			setAccountSaving(false);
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

	const handleUpgrade = (plan: string) => {
		console.log(`Upgrading to ${plan} - ${billingCycle}`);
	};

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
		void persistNotificationSettings({ allowAll: checked });
	};

	const handleNotifyRemindersChange = (checked: boolean) => {
		setNotifyReminders(checked);
		void persistNotificationSettings({ notifyReminders: checked });
	};

	const handleNotifyRoutineChange = (checked: boolean) => {
		setNotifyRoutine(checked);
		void persistNotificationSettings({ notifyRoutine: checked });
	};

	const handleNotifyDeadlinesChange = (checked: boolean) => {
		setNotifyDeadlines(checked);
		void persistNotificationSettings({ notifyDeadlines: checked });
	};

	const handleToggle = (
		setter: React.Dispatch<React.SetStateAction<boolean>>,
	) => setter((v) => !v);

	const savings =
		billingCycle === 'yearly'
			? ((plans.premium.price.monthly * 12 - plans.premium.price.yearly) /
					(plans.premium.price.monthly * 12)) *
				100
			: 0;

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
				<OpenSettingsTabFromQuery setTab={setTab} />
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
					<Top title="Settings" />

					{/* Settings Section */}
					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: { xs: 'column', md: 'row' },
							width: '100%',
							alignItems: { xs: 'stretch', md: 'flex-start' },
							justifyContent: 'center',
							px: { xs: 2, md: 3 },
							py: { xs: 2, md: 3 },
							gap: { xs: 2, md: 3 },
						}}
					>
						{/* Menu */}
						<Sheet
							sx={{
								minWidth: { xs: '100%', md: '25%' },
								p: 0,
								bgcolor: 'transparent',
								border: 'none',
								boxShadow: 'none',
								display: 'flex',
								flexDirection: 'column',
								gap: 1,
							}}
						>
							<List sx={kronaSettingsNavListSx}>
								{SETTINGS_TABS.map((tabItem, idx) => (
									<ListItem key={tabItem.label} sx={{ p: 0 }}>
										<ListItemButton
											selected={tab === idx}
											onClick={() => setTab(idx)}
											sx={{
												...kronaSettingsTabButtonSx(tab === idx),
												py: 1.65,
												fontSize: 'calc(var(--krona-control-font-size) * 1.1)',
											}}
										>
											<ListItemDecorator>{tabItem.icon}</ListItemDecorator>
											<ListItemContent>{tabItem.label}</ListItemContent>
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
								minWidth: 320,
								maxWidth: '100%',
								width: '100%',
								p: { xs: 2, md: 4 },
								display: 'flex',
								flexDirection: 'column',
								gap: 3,
							}}
						>
							{/* Notifications Settings (first tab) */}
							{tab === 0 && (
								<>
									<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
										Notification Settings
									</Typography>

									{/* Allow Notifications */}
									<Box
										sx={{
											p: 2,
											bgcolor: 'rgba(99, 102, 241, 0.15)',
											borderRadius: '20px',
											border: '1px solid rgba(99, 102, 241, 0.3)',
											display: 'flex',
											justifyContent: 'space-between',
											alignItems: 'center',
										}}
									>
										<Box>
											<Typography
												level="body-md"
												sx={{ color: '#fff', fontWeight: 600 }}
											>
												Allow Notifications
											</Typography>
											<Typography
												level="body-sm"
												sx={{ color: 'rgba(255,255,255,0.6)' }}
											>
												Enable or disable all notifications at once
											</Typography>
										</Box>
										<Switch
											checked={allowAllNotifications}
											onChange={(e) =>
												handleAllowAllNotificationsChange(e.target.checked)
											}
											sx={{
												'--Switch-trackWidth': '48px',
												'--Switch-trackHeight': '24px',
												'--Switch-trackRadius': '24px',
											}}
										/>
									</Box>

									<Divider sx={{ my: 1 }} />

									{/* Toggles */}
									<Box
										sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
									>
										{[
											{
												label: 'Allow Sound',
												desc: 'Play sounds for reminders and timer alerts',
												value: allowSound,
												onToggle: () =>
													handleAllowSoundChange(!allowSound),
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
												desc: 'Get notified about upcoming reminders',
												value: notifyReminders,
												onToggle: () =>
													handleNotifyRemindersChange(!notifyReminders),
											},
											{
												label: 'Routine',
												desc: 'Receive routine-related notifications',
												value: notifyRoutine,
												onToggle: () =>
													handleNotifyRoutineChange(!notifyRoutine),
											},
											{
												label: 'Deadlines',
												desc: 'Alerts for upcoming or overdue deadlines',
												value: notifyDeadlines,
												onToggle: () =>
													handleNotifyDeadlinesChange(!notifyDeadlines),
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
														sx={{ color: '#fff', fontWeight: 600, mb: 0.5 }}
													>
														{row.label}
													</Typography>
													<Typography
														level="body-sm"
														sx={{ color: 'rgba(255,255,255,0.6)' }}
													>
														{row.desc}
													</Typography>
												</Box>
												<Switch
													checked={row.value}
													onChange={row.onToggle}
													disabled={!allowAllNotifications}
													sx={{ '--Switch-trackRadius': '24px' }}
												/>
											</Box>
										))}
									</Box>
								</>
							)}

							{/* Notifications Tab (disabled - moved to first tab) */}
							{tab === -1 && (
								<>
									<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
										Notifications
									</Typography>

									{/* Allow All Toggle */}
									<Box
										sx={{
											p: 2,
											bgcolor: 'rgba(99, 102, 241, 0.15)',
											borderRadius: '20px', // Fully round
											border: '1px solid rgba(99, 102, 241, 0.3)',
											display: 'flex',
											justifyContent: 'space-between',
											alignItems: 'center',
										}}
									>
										<Box>
											<Typography
												level="body-md"
												sx={{ color: '#fff', fontWeight: 600 }}
											>
												Allow All Notifications
											</Typography>
											<Typography
												level="body-sm"
												sx={{ color: 'rgba(255,255,255,0.6)' }}
											>
												Enable or disable all notifications at once
											</Typography>
										</Box>
										<Switch
											checked={allowAllNotifications}
											onChange={(e) =>
												handleAllowAllNotificationsChange(e.target.checked)
											}
											sx={{
												'--Switch-trackWidth': '48px',
												'--Switch-trackHeight': '24px',
												'--Switch-trackRadius': '24px', // Fully round
											}}
										/>
									</Box>

									<Divider sx={{ my: 1 }} />

									{/* Disabled old Notifications content */}
									<Box />
								</>
							)}

							{/* Plans Tab */}
							{tab === 1 && (
								<>
									<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
										Plans & Subscription
									</Typography>

									<Box
										sx={{
											p: 2,
											bgcolor: 'rgba(99, 102, 241, 0.15)',
											borderRadius: '20px', // Fully round
											border: '1px solid rgba(99, 102, 241, 0.3)',
											mb: 2,
										}}
									>
										<Typography level="body-md" sx={{ color: '#fff' }}>
											Current Plan:{' '}
											<b>
												{currentPlan === 'free' ? 'Free' : 'Premium'} (
												{billingCycle === 'monthly' ? 'Monthly' : 'Yearly'})
											</b>
										</Typography>
									</Box>

									<Box
										sx={{
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											gap: 2,
											p: 1,
											bgcolor: 'rgba(255,255,255,0.08)',
											borderRadius: '50px', // Fully round pill shape
											width: 'fit-content',
											mx: 'auto',
											mb: 3,
										}}
									>
										<Typography
											level="body-md"
											sx={{
												color:
													billingCycle === 'monthly'
														? '#fff'
														: 'rgba(255,255,255,0.5)',
												fontWeight: billingCycle === 'monthly' ? 600 : 400,
												transition: 'all 0.2s',
											}}
										>
											Monthly
										</Typography>
										<Switch
											checked={billingCycle === 'yearly'}
											onChange={(e) =>
												setBillingCycle(e.target.checked ? 'yearly' : 'monthly')
											}
											sx={{
												'--Switch-trackWidth': '48px',
												'--Switch-trackHeight': '24px',
												'--Switch-trackRadius': '24px', // Fully round
											}}
										/>
										<Typography
											component="div"
											level="body-md"
											sx={{
												color:
													billingCycle === 'yearly'
														? '#fff'
														: 'rgba(255,255,255,0.5)',
												fontWeight: billingCycle === 'yearly' ? 600 : 400,
												transition: 'all 0.2s',
												display: 'flex',
												alignItems: 'center',
												gap: 1,
											}}
										>
											Yearly
											{billingCycle === 'yearly' && (
												<Chip
													size="sm"
													sx={{
														bgcolor: '#10b981',
														color: '#fff',
														fontWeight: 700,
														fontSize: '0.75rem',
														borderRadius: '50px', // Fully round
													}}
												>
													Save {Math.round(savings)}%
												</Chip>
											)}
										</Typography>
									</Box>

									<Box
										sx={{
											display: 'grid',
											gridTemplateColumns: '1fr 1fr',
											gap: 3,
										}}
									>
										{/* Free Plan */}
										<Card
											variant="outlined"
											sx={{
												bgcolor: 'rgba(255,255,255,0.04)',
												borderColor:
													currentPlan === 'free'
														? plans.free.color
														: 'rgba(255,255,255,0.1)',
												borderWidth: currentPlan === 'free' ? 2 : 1,
												borderRadius: '24px', // Fully round
												p: 2,
												position: 'relative',
												transition: 'all 0.3s',
												'&:hover': {
													borderColor: plans.free.color,
													transform: 'translateY(-4px)',
												},
											}}
										>
											{currentPlan === 'free' && (
												<Chip
													size="sm"
													sx={{
														position: 'absolute',
														top: -12,
														right: 16,
														bgcolor: plans.free.color,
														color: '#fff',
														fontWeight: 700,
														borderRadius: '50px', // Fully round
													}}
												>
													Current
												</Chip>
											)}
											<CardContent>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 1.5,
														mb: 2,
													}}
												>
													<Box
														sx={{
															p: 1,
															borderRadius: '50%', // Fully round icon
															bgcolor: `${plans.free.color}30`,
															color: plans.free.color,
															display: 'flex',
														}}
													>
														{plans.free.icon}
													</Box>
													<Typography
														level="h3"
														sx={{ fontWeight: 700, color: '#fff' }}
													>
														{plans.free.name}
													</Typography>
												</Box>

												<Box sx={{ mb: 2 }}>
													<Typography
														level="h1"
														sx={{
															fontWeight: 800,
															fontSize: '2.5rem',
															display: 'flex',
															alignItems: 'baseline',
															gap: 0.5,
															color: '#fff',
														}}
													>
														$0
														<Typography
															level="body-md"
															sx={{ color: 'rgba(255,255,255,0.5)' }}
														>
															/month
														</Typography>
													</Typography>
												</Box>

												<Button
													fullWidth
													disabled={currentPlan === 'free'}
													sx={{
														borderRadius: '50px', // Fully round button
														height: 44,
														fontWeight: 600,
														mb: 2,
														bgcolor:
															currentPlan === 'free'
																? 'rgba(255,255,255,0.1)'
																: plans.free.color,
														color: '#fff',
														'&:hover': {
															bgcolor:
																currentPlan === 'free'
																	? 'rgba(255,255,255,0.1)'
																	: `${plans.free.color}dd`,
														},
													}}
												>
													{currentPlan === 'free'
														? 'Current Plan'
														: 'Downgrade'}
												</Button>

												<List sx={{ gap: 1, '--ListItem-paddingY': '4px' }}>
													{plans.free.features.map((feature, idx) => (
														<ListItem key={idx} sx={{ gap: 1, p: 0 }}>
															<ListItemDecorator
																sx={{
																	minWidth: 20,
																	color: feature.included
																		? '#10b981'
																		: 'rgba(255,255,255,0.3)',
																}}
															>
																{feature.included ? (
																	<Check size={16} />
																) : (
																	<X size={16} />
																)}
															</ListItemDecorator>
															<Typography
																level="body-sm"
																sx={{
																	color: feature.included
																		? 'rgba(255,255,255,0.9)'
																		: 'rgba(255,255,255,0.4)',
																	textDecoration: feature.included
																		? 'none'
																		: 'line-through',
																}}
															>
																{feature.name}
															</Typography>
														</ListItem>
													))}
												</List>
											</CardContent>
										</Card>

										{/* Premium Plan */}
										<Card
											variant="outlined"
											sx={{
												bgcolor: 'rgba(99, 102, 241, 0.1)',
												borderColor:
													currentPlan === 'premium'
														? plans.premium.color
														: 'rgba(99, 102, 241, 0.3)',
												borderWidth: 2,
												borderRadius: '24px', // Fully round
												p: 2,
												position: 'relative',
												transition: 'all 0.3s',
												'&:hover': {
													borderColor: plans.premium.color,
													transform: 'translateY(-4px)',
												},
											}}
										>
											<Chip
												size="sm"
												sx={{
													position: 'absolute',
													top: -12,
													right: 16,
													bgcolor: plans.premium.color,
													color: '#fff',
													fontWeight: 700,
													borderRadius: '50px', // Fully round
												}}
											>
												{currentPlan === 'premium' ? 'Current' : 'Popular'}
											</Chip>
											<CardContent>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: 1.5,
														mb: 2,
													}}
												>
													<Box
														sx={{
															p: 1,
															borderRadius: '50%', // Fully round icon
															bgcolor: plans.premium.color,
															color: '#fff',
															display: 'flex',
														}}
													>
														{plans.premium.icon}
													</Box>
													<Typography
														level="h3"
														sx={{ fontWeight: 700, color: '#fff' }}
													>
														{plans.premium.name}
													</Typography>
												</Box>

												<Box sx={{ mb: 2 }}>
													<Typography
														level="h1"
														sx={{
															fontWeight: 800,
															fontSize: '2.5rem',
															display: 'flex',
															alignItems: 'baseline',
															gap: 0.5,
															color: '#fff',
														}}
													>
														${billingCycle === 'yearly' ? '5' : '6'}
														<Typography
															level="body-md"
															sx={{ color: 'rgba(255,255,255,0.5)' }}
														>
															/month
														</Typography>
													</Typography>
													<Typography
														level="body-sm"
														sx={{ color: 'rgba(255,255,255,0.6)' }}
													>
														{billingCycle === 'yearly'
															? 'Billed $60 annually'
															: 'Billed monthly'}
													</Typography>
												</Box>

												<Button
													fullWidth
													disabled={currentPlan === 'premium'}
													onClick={() => handleUpgrade('premium')}
													sx={{
														borderRadius: '50px', // Fully round button
														height: 44,
														fontWeight: 600,
														mb: 2,
														bgcolor: plans.premium.color,
														color: '#fff',
														'&:hover': {
															bgcolor: `${plans.premium.color}dd`,
														},
														'&:disabled': {
															bgcolor: 'rgba(255,255,255,0.1)',
															color: 'rgba(255,255,255,0.5)',
														},
													}}
												>
													{currentPlan === 'premium'
														? 'Current Plan'
														: 'Upgrade'}
												</Button>

												<List sx={{ gap: 1, '--ListItem-paddingY': '4px' }}>
													{plans.premium.features.map((feature, idx) => (
														<ListItem key={idx} sx={{ gap: 1, p: 0 }}>
															<ListItemDecorator
																sx={{
																	minWidth: 20,
																	color: '#10b981',
																}}
															>
																<Check size={16} />
															</ListItemDecorator>
															<Typography
																level="body-sm"
																sx={{ color: 'rgba(255,255,255,0.9)' }}
															>
																{feature.name}
															</Typography>
														</ListItem>
													))}
												</List>
											</CardContent>
										</Card>
									</Box>
								</>
							)}

							{/* Account Tab */}
							{tab === 2 && (
								<>
									<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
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
												value={email}
												onChange={(e) => setEmail(e.target.value)}
												sx={{
													...kronaSettingsInputSx,
													color: 'var(--krona-text)',
													'& input': { color: 'var(--krona-text)' },
												}}
											/>
										</SettingsField>
										<SettingsField label="Password">
											<Input
												type="password"
												value={password}
												onChange={(e) => setPassword(e.target.value)}
												sx={{
													...kronaSettingsInputSx,
													color: 'var(--krona-text)',
													'& input': { color: 'var(--krona-text)' },
												}}
											/>
										</SettingsField>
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
											onClick={async () => {
												try {
													const supabase = createClient();
													await supabase.auth.signOut();
													router.push('/login');
												} catch {}
											}}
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
									<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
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
												value={workMinutes}
												onChange={(e) => setWorkMinutes(Number(e.target.value))}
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
												value={longBreakMinutes}
												onChange={(e) => setLongBreakMinutes(Number(e.target.value))}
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
													sx={{ color: '#fff', fontWeight: 600 }}
												>
													Auto-start next period
												</Typography>
												<Typography
													level="body-sm"
													sx={{ color: 'rgba(255,255,255,0.6)', mt: 0.5 }}
												>
													When off, a bell rings at the end of work or rest and
													you press play to begin the next period.
												</Typography>
											</Box>
											<Switch
												checked={autoAdvance}
												onChange={(e) =>
													handleAutoAdvanceChange(e.target.checked)
												}
												sx={{
													'--Switch-trackWidth': '48px',
													'--Switch-trackHeight': '24px',
													'--Switch-trackRadius': '24px',
													flexShrink: 0,
												}}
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
										<Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 0.5 }}>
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
				</Box>
			</Box>
		</CssVarsProvider>
	);
}

'use client';

import * as React from 'react';
import {
	Box,
	Button,
	CssBaseline,
	CssVarsProvider,
	Input,
	Sheet,
	Table,
	Typography,
	Tab,
	TabList,
	Tabs,
	FormHelperText,
	Select,
	Option,
	Modal,
	ModalDialog,
	FormControl,
	FormLabel,
	extendTheme,
	IconButton,
	Menu,
	MenuItem,
	Dropdown,
	MenuButton,
} from '@mui/joy';
import {
	Sun,
	MoonIcon,
	Plus,
	BarChart3,
	List as ListIcon,
	PieChart,
	Search,
	MoreVertical,
	Edit,
	Trash2,
} from 'lucide-react';
import dayjs from 'dayjs';
import Sidemenu from '@/components/Sidemenu';
import Background from '@/components/Background';
import Top from '@/components/Top';
import { supabase } from '@/lib/supabaseClient';

import dynamic from 'next/dynamic';
import {
	Chart as ChartJS,
	ArcElement,
	Tooltip,
	Legend,
	CategoryScale,
	LinearScale,
	BarElement,
} from 'chart.js';

ChartJS.register(
	ArcElement,
	Tooltip,
	Legend,
	CategoryScale,
	LinearScale,
	BarElement,
);

const Pie = dynamic(() => import('react-chartjs-2').then((mod) => mod.Pie), {
	ssr: false,
});
const Bar = dynamic(() => import('react-chartjs-2').then((mod) => mod.Bar), {
	ssr: false,
});

// Categories
const categories = ['Personal', 'Work', 'Invoices', 'Materials', 'Others'];
const types = ['Income', 'Expense'];

type FinanceRecord = {
	id?: string;
	type: (typeof types)[number];
	category: (typeof categories)[number] | string;
	amount: number;
	date: string;
	note: string;
};

// Example data
const initialRecords: FinanceRecord[] = [
	{
		type: 'Income',
		category: 'Work',
		amount: 1200,
		date: '2025-10-01',
		note: 'Freelance project',
	},
	{
		type: 'Expense',
		category: 'Materials',
		amount: 300,
		date: '2025-10-03',
		note: 'Bought supplies',
	},
	{
		type: 'Income',
		category: 'Invoices',
		amount: 800,
		date: '2025-10-10',
		note: 'Invoice #123',
	},
	{
		type: 'Expense',
		category: 'Personal',
		amount: 150,
		date: '2025-10-12',
		note: 'Groceries',
	},
];

// Modal for adding a new record
function AddFinanceModal({
	open,
	onClose,
	onAdd,
}: {
	open: boolean;
	onClose: () => void;
	onAdd: (record: FinanceRecord) => void;
}) {
	const [type, setType] = React.useState('Income');
	const [category, setCategory] = React.useState('Personal');
	const [amount, setAmount] = React.useState('');
	const [date, setDate] = React.useState(dayjs().format('YYYY-MM-DD'));
	const [note, setNote] = React.useState('');
	const [error, setError] = React.useState('');

	const handleAdd = () => {
		if (!amount || isNaN(Number(amount)) || Number(amount) <= 0) {
			setError('Please enter a valid amount.');
			return;
		}
		setError('');
		onAdd({
			type,
			category,
			amount: Number(amount),
			date,
			note,
		});
		setType('Income');
		setCategory('Personal');
		setAmount('');
		setDate(dayjs().format('YYYY-MM-DD'));
		setNote('');
		onClose();
	};

	React.useEffect(() => {
		if (!open) setError('');
	}, [open]);

	return (
		<Modal open={open} onClose={onClose}>
			<ModalDialog>
				<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
					Add New Record
				</Typography>
				<FormControl sx={{ mb: 2 }}>
					<FormLabel sx={{ color: '#fff' }}>Type</FormLabel>
					<Select value={type} onChange={(_, v) => setType(v || 'Income')}>
						{types.map((t) => (
							<Option key={t} value={t}>
								{t}
							</Option>
						))}
					</Select>
				</FormControl>
				<FormControl sx={{ mb: 2 }}>
					<FormLabel sx={{ color: '#fff' }}>Category</FormLabel>
					<Select
						value={category}
						onChange={(_, v) => setCategory(v || 'Personal')}
					>
						{categories.map((c) => (
							<Option key={c} value={c}>
								{c}
							</Option>
						))}
					</Select>
				</FormControl>
				<FormControl sx={{ mb: 2 }} error={!!error}>
					<FormLabel sx={{ color: '#fff' }}>Amount</FormLabel>
					<Input
						type="number"
						value={amount}
						onChange={(e) => setAmount(e.target.value)}
						slotProps={{ input: { min: 0 } }}
						sx={{
							color: '#fff',
							'& input': { color: '#fff' },
						}}
					/>
					{!!error && <FormHelperText>{error}</FormHelperText>}
				</FormControl>
				<FormControl sx={{ mb: 2 }}>
					<FormLabel sx={{ color: '#fff' }}>Date</FormLabel>
					<Input
						type="date"
						value={date}
						onChange={(e) => setDate(e.target.value)}
						sx={{
							color: '#fff',
							'& input': { color: '#fff' },
						}}
					/>
				</FormControl>
				<FormControl sx={{ mb: 2 }}>
					<FormLabel sx={{ color: '#fff' }}>Note</FormLabel>
					<Input
						value={note}
						onChange={(e) => setNote(e.target.value)}
						sx={{
							color: '#fff',
							'& input': { color: '#fff' },
							'& input::placeholder': { color: 'rgba(255,255,255,0.64)' },
						}}
					/>
				</FormControl>
				<Button
					onClick={handleAdd}
					variant="solid"
					color="primary"
					fullWidth
					sx={{ color: '#fff' }}
				>
					Add Record
				</Button>
			</ModalDialog>
		</Modal>
	);
}

// Pie chart component for Analytics
function AnalyticsPieChart({ data }: { data: FinanceRecord[] }) {
	const income = data
		.filter((r) => r.type === 'Income')
		.reduce((sum, r) => sum + r.amount, 0);
	const expenses = data
		.filter((r) => r.type === 'Expense')
		.reduce((sum, r) => sum + r.amount, 0);
	const profit = income - expenses;

	const total = income + expenses;
	const incomePercent = total > 0 ? ((income / total) * 100).toFixed(1) : '0';
	const expensesPercent =
		total > 0 ? ((expenses / total) * 100).toFixed(1) : '0';

	const pieData = {
		labels: ['Income', 'Expenses'],
		datasets: [
			{
				data: [income, expenses],
				backgroundColor: ['#4ade80', '#f87171'],
				borderColor: ['#4ade80', '#f87171'],
				borderWidth: 2,
			},
		],
	};

	const categoryBreakdown: Record<string, number> = {};
	data.forEach((rec) => {
		if (rec.type === 'Income') {
			categoryBreakdown[rec.category] =
				(categoryBreakdown[rec.category] || 0) + rec.amount;
		}
	});

	return (
								<Box
									sx={{
				display: 'flex',
				flexDirection: { xs: 'column', md: 'row' },
				gap: 4,
				alignItems: 'center',
				p: { xs: 2, md: 4 },
				borderRadius: '16px',
				border: '1px solid rgba(255,255,255,0.24)',
				background: 'transparent',
			}}
		>
			{/* Pie Chart */}
			<Box
				sx={{
					width: { xs: '100%', md: 460 },
					maxWidth: 520,
					aspectRatio: '1 / 1',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<Pie
					data={pieData}
					options={{
						responsive: true,
						maintainAspectRatio: true,
						plugins: {
							legend: {
								display: false,
							},
							tooltip: {
								callbacks: {
									label: function (context) {
										const label = context.label || '';
										const value = context.parsed;
										const percent =
											context.dataIndex === 0 ? incomePercent : expensesPercent;
										return `${label}: $${value} (${percent}%)`;
									},
								},
							},
						},
					}}
				/>
			</Box>

			{/* Legend and Stats */}
			<Box
				sx={{
					display: 'flex',
					flexDirection: 'column',
					gap: 3,
					width: { xs: '100%', md: 'auto' },
				}}
			>
				{/* Income */}
				<Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
						<Box
							sx={{
								width: 16,
								height: 16,
								borderRadius: '4px',
								bgcolor: '#4ade80',
							}}
						/>
						<Typography
							level="body-lg"
							sx={{ color: '#fff', fontWeight: 600, fontSize: 18 }}
						>
							Income
						</Typography>
					</Box>
					<Typography
						sx={{
							color: '#4ade80',
							fontSize: 28,
							fontWeight: 600,
							fontFamily: 'Poppins, sans-serif',
						}}
					>
						${income.toLocaleString()}
					</Typography>
					<Typography
						level="body-sm"
						sx={{ color: 'rgba(255,255,255,0.64)', mt: 0.5 }}
					>
						{incomePercent}% of total
					</Typography>
				</Box>

				{/* Expenses */}
				<Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
						<Box
							sx={{
								width: 16,
								height: 16,
								borderRadius: '4px',
								bgcolor: '#f87171',
							}}
						/>
						<Typography
							level="body-lg"
							sx={{ color: '#fff', fontWeight: 600, fontSize: 18 }}
						>
							Expenses
						</Typography>
					</Box>
					<Typography
						sx={{
							color: '#f87171',
							fontSize: 28,
							fontWeight: 600,
							fontFamily: 'Poppins, sans-serif',
						}}
					>
						${expenses.toLocaleString()}
					</Typography>
					<Typography
						level="body-sm"
						sx={{ color: 'rgba(255,255,255,0.64)', mt: 0.5 }}
					>
						{expensesPercent}% of total
					</Typography>
				</Box>

				{/* Profit */}
				<Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
						<Box
							sx={{
								width: 16,
								height: 16,
								borderRadius: '4px',
								bgcolor: '#6366f1',
							}}
						/>
						<Typography
							level="body-lg"
							sx={{ color: '#fff', fontWeight: 600, fontSize: 18 }}
						>
							Profit
						</Typography>
					</Box>
					<Typography
						sx={{
							color: '#6366f1',
							fontSize: 28,
							fontWeight: 600,
							fontFamily: 'Poppins, sans-serif',
						}}
					>
						${profit.toLocaleString()}
					</Typography>
				</Box>

				{/* Income Categories */}
				{Object.keys(categoryBreakdown).length > 0 && (
					<Box sx={{ mt: 2 }}>
						<Typography
							level="body-md"
							sx={{
								color: '#fff',
								fontWeight: 600,
								mb: 1.5,
								fontSize: 16,
							}}
						>
							Income by Category
						</Typography>
						{Object.entries(categoryBreakdown).map(([cat, amt]) => (
							<Box
								key={cat}
								sx={{
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'center',
									py: 0.5,
								}}
							>
								<Typography
									level="body-sm"
									sx={{ color: 'rgba(255,255,255,0.84)' }}
								>
									{cat}
								</Typography>
								<Typography
									level="body-sm"
									sx={{ color: '#4ade80', fontWeight: 600 }}
								>
									${amt.toLocaleString()}
								</Typography>
							</Box>
						))}
					</Box>
				)}
			</Box>
		</Box>
	);
}

// Pie and Bar chart components
function PieChartView({ data }: { data: FinanceRecord[] }) {
	// Pie for expenses and income by category
	const incomeData: Record<string, number> = {};
	const expenseData: Record<string, number> = {};
	data.forEach((rec) => {
		if (rec.type === 'Income') {
			incomeData[rec.category] = (incomeData[rec.category] || 0) + rec.amount;
		} else {
			expenseData[rec.category] = (expenseData[rec.category] || 0) + rec.amount;
		}
	});

	const pieData = {
		labels: [
			...Object.keys(incomeData).map((c) => `Income: ${c}`),
			...Object.keys(expenseData).map((c) => `Expense: ${c}`),
		],
		datasets: [
			{
				data: [...Object.values(incomeData), ...Object.values(expenseData)],
				backgroundColor: [
					'#4ade80',
					'#22d3ee',
					'#818cf8',
					'#fbbf24',
					'#f472b6', // income
					'#f87171',
					'#facc15',
					'#a3e635',
					'#38bdf8',
					'#f472b6', // expense
				],
			},
		],
	};

	return (
		<Box
			sx={{
				width: '100%',
				maxWidth: 480,
				border: '1px solid #e0e9ff',
				borderRadius: 3,
				background: 'background.body',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				p: 2,
			}}
		>
			<Box sx={{ width: '100%', maxWidth: 360, aspectRatio: '1 / 1' }}>
				<Pie data={pieData} />
			</Box>
		</Box>
	);
}
function BarChartView({ data }: { data: FinanceRecord[] }) {
	// Bar for income, expenses, profit by day
	// Group by date
	const byDate: Record<string, { income: number; expense: number }> = {};
	data.forEach((rec) => {
		if (!byDate[rec.date]) byDate[rec.date] = { income: 0, expense: 0 };
		if (rec.type === 'Income') byDate[rec.date].income += rec.amount;
		else byDate[rec.date].expense += rec.amount;
	});
	const dates = Object.keys(byDate).sort();
	const incomeArr = dates.map((d) => byDate[d].income);
	const expenseArr = dates.map((d) => byDate[d].expense);
	const profitArr = dates.map((d) => byDate[d].income - byDate[d].expense);

	const barData = {
		labels: dates,
		datasets: [
			{
				label: 'Income',
				data: incomeArr,
				backgroundColor: '#4ade80',
			},
			{
				label: 'Expenses',
				data: expenseArr,
				backgroundColor: '#f87171',
			},
			{
				label: 'Profit',
				data: profitArr,
				backgroundColor: '#6366f1',
			},
		],
	};

	return (
		<Box
			sx={{
				width: '100%',
				maxWidth: 720,
				border: '1px solid #e0e9ff',
				borderRadius: 3,
				background: 'background.body',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				p: 2,
			}}
		>
			<Box sx={{ width: '100%', maxWidth: 680 }}>
				<Bar
					data={barData}
					options={{
						responsive: true,
						plugins: { legend: { position: 'top' as const } },
					}}
				/>
			</Box>
		</Box>
	);
}

const theme = extendTheme({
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
				text: {
					primary: '#fff',
					secondary: '#fff',
				},
			},
		},
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

const dateRanges = [
	{ label: 'All', value: '' },
	{ label: 'Last Week', value: 'last_week' },
	{ label: 'Last Month', value: 'last_month' },
	{ label: 'Last Year', value: 'last_year' },
];

export default function FinancesPage() {
	const [tab, setTab] = React.useState(0);
	const [openAddModal, setOpenAddModal] = React.useState(false);
	const [records, setRecords] = React.useState(initialRecords);
	const [userId, setUserId] = React.useState<string | null>(null);
	const [search, setSearch] = React.useState('');
	const [dateFilter, setDateFilter] = React.useState('');
	const [range, setRange] = React.useState('');
	const [menuAnchor, setMenuAnchor] = React.useState<null | HTMLElement>(null);
	const [menuIdx, setMenuIdx] = React.useState<number | null>(null);

	React.useEffect(() => {
		(async () => {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setRecords([]);
				setUserId(null);
				return;
			}
			setUserId(user.id);
			const { data } = await supabase
				.from('finances')
				.select('id, name, type, amount, date_created, note')
				.eq('user_id', user.id)
				.order('created_at', { ascending: true });
			if (!data) return;
			setRecords(
				data.map((row) => ({
					id: row.id,
					type: row.type === 'income' ? 'Income' : 'Expense',
					category: row.name || 'Others',
					amount: Number(row.amount ?? 0),
					date: row.date_created,
					note: row.note || '',
				})),
			);
		})();
	}, []);

	const handleMenuOpen = (
		event: React.MouseEvent<HTMLButtonElement>,
		idx: number,
	) => {
		setMenuAnchor(event.currentTarget);
		setMenuIdx(idx);
	};

	const handleMenuClose = () => {
		setMenuAnchor(null);
		setMenuIdx(null);
	};

	const handleEdit = (idx: number) => {
		// Implement edit functionality
		console.log('Edit record:', idx);
		handleMenuClose();
	};

	const handleDelete = (idx: number) => {
		const rec = filteredRecords[idx];
		if (rec?.id && userId) {
			void supabase
				.from('finances')
				.delete()
				.eq('id', rec.id)
				.eq('user_id', userId);
		}
		setRecords((prev) =>
			rec?.id ? prev.filter((r) => r.id !== rec.id) : prev.filter((_, i) => i !== idx),
		);
		handleMenuClose();
	};

	// Filtered records for table and graphs
	let filteredRecords = records;
	if (tab === 0 && search) {
		filteredRecords = filteredRecords.filter(
			(r) =>
				r.note.toLowerCase().includes(search.toLowerCase()) ||
				r.category.toLowerCase().includes(search.toLowerCase()),
		);
	}
	if (tab === 1) {
		let from: dayjs.Dayjs | null = null;
		if (range === 'last_week') from = dayjs().subtract(7, 'day');
		if (range === 'last_month') from = dayjs().subtract(1, 'month');
		if (range === 'last_year') from = dayjs().subtract(1, 'year');
		if (from) {
			filteredRecords = filteredRecords.filter((r) => dayjs(r.date).isAfter(from));
		}
		if (dateFilter) {
			filteredRecords = filteredRecords.filter((r) => r.date === dateFilter);
		}
	}

	// Calculate totals
	const income = filteredRecords
		.filter((r) => r.type === 'Income')
		.reduce((sum, r) => sum + r.amount, 0);
	const expenses = filteredRecords
		.filter((r) => r.type === 'Expense')
		.reduce((sum, r) => sum + r.amount, 0);
	const profit = income - expenses;

	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />
			<Box
				sx={{
					display: 'flex',
					minHeight: '100vh',
					bgcolor: 'background.body',
					position: 'relative',
					color: '#fff',
				}}
			>
				{/* Background */}
				<Background />
				<Sidemenu />
					<Box
						className="krona-main-content"
						sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}
					>
						<Top title="Finances" />
						<Box sx={{ px: { xs: 2, md: 0 }, pb: { xs: 2, md: 0 }, flex: 1 }}>
						{/* Tabs, Search, Add Button */}
						<Box
							sx={{
								display: 'flex',
								flexDirection: { xs: 'column', md: 'row' },
								alignItems: { xs: 'stretch', md: 'center' },
								gap: { xs: 2, md: 0 },
								bgcolor: 'transparent',
								minHeight: { md: 96 },
								position: 'relative',
							}}
						>
							{/* Custom Toggle Tabs */}
							<Box
								sx={{
									minWidth: 220,
									height: 48,
									minHeight: 48,
									maxHeight: 48,
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									flexWrap: { xs: 'wrap', md: 'nowrap' },
									background: 'transparent',
									borderRadius: '100px',
										border: '1px solid rgba(255,255,255,0.24)',
										boxShadow: 'none',
										p: 0.5,
									}}
							>
								<Button
									variant={tab === 0 ? 'solid' : 'plain'}
									color="primary"
									sx={{
										fontWeight: 600,
										fontSize: 16,
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										height: 40,
										minHeight: 40,
										maxHeight: 40,
										borderRadius: '100px',
										px: 2.5,
										color: '#fff',
										background:
											tab === 0
												? 'var(--krona-accent-gradient)'
												: 'transparent',
											'&:hover': {
												backgroundColor:
													tab === 0
														? 'var(--krona-accent-gradient-hover)'
														: 'rgba(255,255,255,0.08)',
											},
									}}
									onClick={() => setTab(0)}
									startDecorator={<ListIcon size={18} />}
								>
									List
								</Button>
								<Button
									variant={tab === 1 ? 'solid' : 'plain'}
									color="primary"
									sx={{
										fontWeight: 600,
										fontSize: 16,
										display: 'flex',
										alignItems: 'center',
										gap: 1,
										height: 40,
										minHeight: 40,
										maxHeight: 40,
										borderRadius: '100px',
										px: 2.5,
										color: '#fff',
										background:
											tab === 1
												? 'var(--krona-accent-gradient)'
												: 'transparent',
											'&:hover': {
												backgroundColor:
													tab === 1
														? 'var(--krona-accent-gradient-hover)'
														: 'rgba(255,255,255,0.08)',
											},
									}}
									onClick={() => setTab(1)}
									startDecorator={<BarChart3 size={18} />}
								>
									Analytics
								</Button>
							</Box>
							{/* Centered Search/Filters */}
							<Box
								sx={{
									flex: 1,
									display: 'flex',
									justifyContent: { xs: 'stretch', md: 'center' },
								}}
							>
								{tab === 0 ? (
									<Input
										placeholder="Search records…"
										value={search}
										onChange={(e) => setSearch(e.target.value)}
										startDecorator={
											<Search size={18} color="rgba(255,255,255,0.64)" />
										}
										sx={{
											borderRadius: '100px',
											width: { xs: '100%', md: 600 },
											maxWidth: '100%',
											bgcolor: 'transparent',
											border: '1px solid rgba(255,255,255,0.48)',
											fontSize: 16,
											height: 48,
											minHeight: 48,
											maxHeight: 48,
											display: 'flex',
											alignItems: 'center',
											color: '#fff',
											'& input': { color: '#fff' },
											'& input::placeholder': {
												color: 'rgba(255,255,255,0.64)',
											},
										}}
									/>
								) : (
									<Box
										sx={{
											display: 'flex',
											gap: 2,
											flexWrap: 'wrap',
											justifyContent: { xs: 'space-between', md: 'center' },
										}}
									>
										<Select
											value={range}
											onChange={(_, v) => setRange(v || '')}
											sx={{
												minWidth: { xs: '48%', md: 140 },
												borderRadius: '100px',
												bgcolor: 'transparent',
												border: '1px solid rgba(255,255,255,0.48)',
												fontSize: 16,
												height: 48,
												minHeight: 48,
												maxHeight: 48,
												color: '#fff',
											}}
										>
											{dateRanges.map((r) => (
												<Option key={r.value} value={r.value}>
													{r.label}
												</Option>
											))}
										</Select>
										<Input
											type="date"
											value={dateFilter}
											onChange={(e) => setDateFilter(e.target.value)}
											sx={{
												minWidth: { xs: '48%', md: 180 },
												borderRadius: '100px',
												bgcolor: 'transparent',
												border: '1px solid rgba(255,255,255,0.48)',
												fontSize: 16,
												height: 48,
												minHeight: 48,
												maxHeight: 48,
												display: 'flex',
												alignItems: 'center',
												color: '#fff',
												'& input': { color: '#fff' },
											}}
											placeholder="Filter by date"
										/>
									</Box>
								)}
							</Box>
							{/* Add Button */}
							{tab === 0 && (
								<Button
									variant="solid"
									color="primary"
									startDecorator={<Plus size={20} />}
									sx={{
										borderRadius: '100px',
										fontWeight: 600,
										fontSize: 16,
										px: 3,
										py: 1.25,
										height: 48,
										minHeight: 48,
										maxHeight: 48,
										display: 'flex',
										alignItems: 'center',
											background: 'var(--krona-accent-gradient)',
											color: '#fff',
											width: { xs: '100%', md: 'auto' },
											'&:hover': {
												background: 'var(--krona-accent-gradient-hover)',
											},
										}}
										onClick={() => setOpenAddModal(true)}
									>
									Add New
								</Button>
							)}
						</Box>
						<AddFinanceModal
							open={openAddModal}
							onClose={() => setOpenAddModal(false)}
							onAdd={(record) => {
								if (!userId) {
									setRecords((prev) => [...prev, record]);
									return;
								}
								void (async () => {
									const { data } = await supabase
										.from('finances')
										.insert([
											{
												user_id: userId,
												name: record.category,
												type: record.type.toLowerCase(),
												amount: record.amount,
												date_created: record.date,
												note: record.note || null,
											},
										])
										.select('id')
										.single();
									setRecords((prev) => [...prev, { ...record, id: data?.id }]);
								})();
							}}
						/>
						{tab === 0 && (
							<>
								<Sheet
									sx={{
										borderRadius: '16px',
										p: { xs: 2, md: 3 },
										background: 'transparent',
										overflowX: { xs: 'auto', md: 'visible' },
									}}
								>
									<Box
										sx={{
											display: 'flex',
											flexDirection: { xs: 'column', md: 'row' },
											gap: { xs: 2, md: 0 },
											mb: '24px',
											justifyContent: 'center',
											width: '100%',
										}}
									>
										<Box
											sx={{
												display: 'flex',
												flexDirection: 'column',
												alignItems: 'center',
												justifyContent: 'center',
												gap: 0.5,
												width: { xs: '100%', md: '33.33%' },
												position: 'relative',
												'&::after': {
													content: '""',
													position: 'absolute',
													right: 0,
													top: '50%',
													transform: 'translateY(-50%)',
													height: { xs: 0, md: '60px' },
													width: { xs: 0, md: '1px' },
													backgroundColor: 'rgba(255,255,255,0.24)',
												},
											}}
										>
											<Typography
												level="body-md"
												sx={{
													color: '#fff',
													fontSize: '18px',
													fontWeight: 500,
													fontFamily: 'Poppins, sans-serif',
												}}
											>
												Income
											</Typography>
											<Typography
												sx={{
													color: '#4ade80',
													fontSize: '30px',
													fontWeight: 600,
													fontFamily: 'Poppins, sans-serif',
												}}
											>
												${income}
											</Typography>
										</Box>

										<Box
											sx={{
												display: 'flex',
												flexDirection: 'column',
												alignItems: 'center',
												justifyContent: 'center',
												gap: 0.5,
												width: '33.33%',
												position: 'relative',
												'&::after': {
													content: '""',
													position: 'absolute',
													right: 0,
													top: '50%',
													transform: 'translateY(-50%)',
													height: '60px',
													width: '1px',
													backgroundColor: 'rgba(255,255,255,0.24)',
												},
											}}
										>
											<Typography
												level="body-md"
												sx={{
													color: '#fff',
													fontSize: '18px',
													fontWeight: 500,
													fontFamily: 'Poppins, sans-serif',
												}}
											>
												Expenses
											</Typography>
											<Typography
												sx={{
													color: '#f87171',
													fontSize: '30px',
													fontWeight: 600,
													fontFamily: 'Poppins, sans-serif',
												}}
											>
												${expenses}
											</Typography>
										</Box>

										<Box
											sx={{
												display: 'flex',
												flexDirection: 'column',
												alignItems: 'center',
												justifyContent: 'center',
												gap: 0.5,
												width: '33.33%',
											}}
										>
											<Typography
												level="body-md"
												sx={{
													color: '#fff',
													fontSize: '18px',
													fontWeight: 500,
													fontFamily: 'Poppins, sans-serif',
												}}
											>
												Profit
											</Typography>
											<Typography
												sx={{
													color: '#6366f1',
													fontSize: '30px',
													fontWeight: 600,
													fontFamily: 'Poppins, sans-serif',
												}}
											>
												${profit}
											</Typography>
										</Box>
									</Box>
									<Table
										borderAxis="xBetween"
										size="lg"
										sx={{
											borderRadius: '16px',
											background: 'transparent',
											minWidth: 900,
											'& th': {
												fontWeight: 700,
												fontSize: 16,
												color: '#fff',
												backgroundColor: 'transparent',
												borderColor: 'rgba(255,255,255,0.24)',
											},
											'& td': {
												fontSize: 15,
												color: '#fff',
												backgroundColor: 'transparent',
												borderColor: 'rgba(255,255,255,0.24)',
											},
											'& tr': {
												backgroundColor: 'transparent',
											},
										}}
									>
										<thead>
											<tr>
												<th>Type</th>
												<th>Category</th>
												<th>Amount</th>
												<th>Date</th>
												<th>Note</th>
											</tr>
										</thead>
										<tbody>
											{filteredRecords.map((rec, idx) => (
												<tr key={rec.note + idx}>
													<td>{rec.type}</td>
													<td>{rec.category}</td>
													<td
														style={{
															color:
																rec.type === 'Income' ? '#4ade80' : '#f87171',
															fontWeight: 600,
														}}
													>
														{rec.type === 'Income' ? '+' : '-'}${rec.amount}
													</td>
													<td>{dayjs(rec.date).format('YYYY-MM-DD')}</td>
													<td>
														<Box
															sx={{
																display: 'flex',
																alignItems: 'center',
																justifyContent: 'space-between',
															}}
														>
															<span>{rec.note}</span>
															<IconButton
																variant="plain"
																color="neutral"
																onClick={(
																	e: React.MouseEvent<HTMLButtonElement>,
																) => handleMenuOpen(e, idx)}
																sx={{
																	color: '#fff',
																	ml: 2,
																}}
															>
																<MoreVertical size={20} />
															</IconButton>
															{menuIdx === idx && (
																<Menu
																	open={Boolean(menuAnchor)}
																	anchorEl={menuAnchor}
																	onClose={handleMenuClose}
																	placement="bottom-end"
																	sx={{ zIndex: 1500 }}
																>
																	<MenuItem onClick={() => handleEdit(idx)}>
																		<Edit
																			size={16}
																			style={{ marginRight: 8 }}
																		/>
																		Edit
																	</MenuItem>
																	<MenuItem
																		color="danger"
																		onClick={() => handleDelete(idx)}
																	>
																		<Trash2
																			size={16}
																			style={{ marginRight: 8 }}
																		/>
																		Delete
																	</MenuItem>
																</Menu>
															)}
														</Box>
													</td>
												</tr>
											))}
										</tbody>
									</Table>
								</Sheet>
							</>
						)}
						{tab === 1 && (
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
								<AnalyticsPieChart data={filteredRecords} />
								<Box sx={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
									<PieChartView data={filteredRecords} />
									<BarChartView data={filteredRecords} />
								</Box>
							</Box>
						)}
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}

'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Chip from '@mui/joy/Chip';
import Sheet from '@mui/joy/Sheet';
import IconButton from '@mui/joy/IconButton';
import ToggleButtonGroup from '@mui/joy/ToggleButtonGroup';
import Input from '@mui/joy/Input';
import Tab from '@mui/joy/Tab';
import Tabs from '@mui/joy/Tabs';
import TabList from '@mui/joy/TabList';
import TabPanel from '@mui/joy/TabPanel';
import Table from '@mui/joy/Table';
import Modal from '@mui/joy/Modal';
import ModalDialog from '@mui/joy/ModalDialog';
import FormControl from '@mui/joy/FormControl';
import FormLabel from '@mui/joy/FormLabel';
import Menu from '@mui/joy/Menu';
import MenuItem from '@mui/joy/MenuItem';
import Dropdown from '@mui/joy/Dropdown';
import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import Card from '@mui/joy/Card';
import CardContent from '@mui/joy/CardContent';
import Divider from '@mui/joy/Divider';

import Sidemenu from '@/components/Sidemenu';
import Background from '@/components/Background';
import {
	Sun,
	MoonIcon,
	Plus,
	Search,
	BarChart3,
	List as ListIcon,
	MoreHorizontal,
	Edit,
	Trash2,
	ChevronDown,
	ChevronUp,
} from 'lucide-react';
import Top from '@/components/Top';
import { supabase } from '@/lib/supabaseClient';

// Register chart.js components
ChartJS.register(ArcElement, Tooltip, Legend);

// Helper to calculate duration left
function getDurationLeft(dueDate: string) {
	const now = new Date();
	const due = new Date(dueDate);
	const diff = due.getTime() - now.getTime();
	if (diff < 0) return 'Overdue';
	const days = Math.floor(diff / (1000 * 60 * 60 * 24));
	if (days === 0) return 'Today';
	if (days === 1) return '1 day';
	if (days < 30) return `${days} days`;
	const months = Math.floor(days / 30);
	if (months === 1) return '1 month';
	return `${months} months`;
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

// Invoice type
type Invoice = {
	id?: string;
	name: string;
	type: string;
	typeEmoji: string;
	occurrence: string;
	dueDate: string;
	amount: number;
};

// Example invoice data
const initialInvoices: Invoice[] = [
	{
		name: 'Adobe Creative Cloud',
		type: 'Software',
		typeEmoji: '💻',
		occurrence: 'Monthly',
		dueDate: '2025-11-10',
		amount: 54.99,
	},
	{
		name: 'Spotify Premium',
		type: 'Music',
		typeEmoji: '🎵',
		occurrence: 'Monthly',
		dueDate: '2025-11-01',
		amount: 9.99,
	},
	{
		name: 'Gym Membership',
		type: 'Fitness',
		typeEmoji: '💪',
		occurrence: 'Yearly',
		dueDate: '2026-01-15',
		amount: 299.0,
	},
	{
		name: 'AWS Hosting',
		type: 'Cloud',
		typeEmoji: '☁️',
		occurrence: 'Monthly',
		dueDate: '2025-10-30',
		amount: 120.0,
	},
	{
		name: 'Domain Renewal',
		type: 'Web',
		typeEmoji: '🌐',
		occurrence: 'Yearly',
		dueDate: '2026-02-01',
		amount: 14.99,
	},
	{
		name: 'Conference Ticket',
		type: 'Event',
		typeEmoji: '🎫',
		occurrence: 'Once',
		dueDate: '2025-12-12',
		amount: 399.0,
	},
];

// For emoji picker, you can use a simple input for now
const typeEmojis = ['💻', '🎵', '💪', '☁️', '🌐', '🎫', '🛒', '📦', '📱', '🏠'];

const columns = [
	{ key: 'name', label: 'Invoice Name' },
	{ key: 'type', label: 'Type' },
	{ key: 'occurrence', label: 'Occurrence' },
	{ key: 'dueDate', label: 'Due Date' },
	{ key: 'duration', label: 'Duration Left' },
	{ key: 'amount', label: 'Amount' },
];

type SortKey = 'name' | 'type' | 'occurrence' | 'dueDate' | 'amount';
type SortOrder = 'asc' | 'desc';

// Pie chart colors (extend as needed)
const PIE_COLORS = [
	'#6366f1',
	'#534FFF',
	'#F59E42',
	'#F36C6C',
	'#5AC8FA',
	'#FFB300',
	'#7B61FF',
	'#FF6F91',
	'#00BFAE',
	'#FFB4D9',
];

export default function App() {
	const [tab, setTab] = React.useState('0');
	const [search, setSearch] = React.useState('');
	const [invoices, setInvoices] = React.useState<Invoice[]>(initialInvoices);
	const [userId, setUserId] = React.useState<string | null>(null);

	// Modal state
	const [modalOpen, setModalOpen] = React.useState(false);
	const [modalEditIdx, setModalEditIdx] = React.useState<number | null>(null);

	// New/Edit invoice state
	const [form, setForm] = React.useState<Invoice>({
		name: '',
		type: '',
		typeEmoji: '',
		occurrence: 'Monthly',
		dueDate: '',
		amount: 0,
	});

	// 3-dots menu state
	const [rowMenuIdx, setRowMenuIdx] = React.useState<number | null>(null);
	const [rowMenuAnchor, setRowMenuAnchor] = React.useState<null | HTMLElement>(
		null,
	);

	// Sorting state
	const [sortKey, setSortKey] = React.useState<SortKey>('dueDate');
	const [sortOrder, setSortOrder] = React.useState<SortOrder>('asc');

	const uiToDbOccurrence = (value: string) => {
		switch (value.toLowerCase()) {
			case 'daily':
				return 'daily';
			case 'weekly':
				return 'weekly';
			case 'monthly':
				return 'monthly';
			case 'yearly':
				return 'yearly';
			default:
				return 'none';
		}
	};

	const dbToUiOccurrence = (value: string | null) => {
		switch (value) {
			case 'daily':
				return 'Daily';
			case 'weekly':
				return 'Weekly';
			case 'monthly':
				return 'Monthly';
			case 'yearly':
				return 'Yearly';
			default:
				return 'Once';
		}
	};

	React.useEffect(() => {
		(async () => {
			const { data: userRes } = await supabase.auth.getUser();
			const user = userRes.user;
			if (!user) {
				setInvoices([]);
				setUserId(null);
				return;
			}
			setUserId(user.id);
			const { data } = await supabase
				.from('invoices')
				.select('id, name, type, due_date, occurrence, amount')
				.eq('user_id', user.id)
				.order('created_at', { ascending: true });
			if (!data) return;
			setInvoices(
				data.map((row) => ({
					id: row.id,
					name: row.name,
					type: row.type,
					typeEmoji: '',
					occurrence: dbToUiOccurrence(row.occurrence),
					dueDate: row.due_date ?? '',
					amount: Number(row.amount ?? 0),
				})),
			);
		})();
	}, []);

	// Filter and sort invoices
	const filteredInvoices = invoices
		.filter((inv) => inv.name.toLowerCase().includes(search.toLowerCase()))
		.sort((a, b) => {
			let aVal: string | number = a[sortKey];
			let bVal: string | number = b[sortKey];
			if (sortKey === 'amount') {
				aVal = Number(aVal);
				bVal = Number(bVal);
			}
			if (sortKey === 'dueDate') {
				aVal = new Date(aVal).getTime();
				bVal = new Date(bVal).getTime();
			}
			if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
			if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
			return 0;
		});

	// Handle modal open for add/edit
	const handleOpenModal = (editIdx: number | null = null) => {
		setModalEditIdx(editIdx);
		if (editIdx !== null) {
			setForm(invoices[editIdx]);
		} else {
			setForm({
				name: '',
				type: '',
				typeEmoji: '',
				occurrence: 'Monthly',
				dueDate: '',
				amount: 0,
			});
		}
		setModalOpen(true);
	};

	// Handle modal save
	const handleSaveInvoice = () => {
		if (
			!form.name ||
			!form.type ||
			!form.typeEmoji ||
			!form.dueDate ||
			!form.occurrence
		)
			return;
		if (modalEditIdx !== null) {
			const editing = invoices[modalEditIdx];
			if (editing?.id && userId) {
				void supabase
					.from('invoices')
					.update({
						name: form.name,
						type: form.type,
						due_date: form.dueDate || null,
						occurrence: uiToDbOccurrence(form.occurrence),
						amount: form.amount,
					})
					.eq('id', editing.id)
					.eq('user_id', userId);
			}
			setInvoices((prev) =>
				prev.map((inv, idx) =>
					idx === modalEditIdx ? { ...form, id: inv.id } : inv,
				),
			);
		} else {
			if (userId) {
				void (async () => {
					const { data } = await supabase
						.from('invoices')
						.insert([
							{
								user_id: userId,
								name: form.name,
								type: form.type,
								due_date: form.dueDate || null,
								occurrence: uiToDbOccurrence(form.occurrence),
								amount: form.amount,
							},
						])
						.select('id')
						.single();
					setInvoices((prev) => [...prev, { ...form, id: data?.id }]);
				})();
			} else {
				setInvoices((prev) => [...prev, { ...form }]);
			}
		}
		setModalOpen(false);
		setModalEditIdx(null);
	};

	// Handle delete
	const handleDeleteInvoice = (idx: number) => {
		const row = invoices[idx];
		if (row?.id && userId) {
			void supabase
				.from('invoices')
				.delete()
				.eq('id', row.id)
				.eq('user_id', userId);
		}
		setInvoices((prev) => prev.filter((_, i) => i !== idx));
		setRowMenuIdx(null);
	};

	// Handle sort
	const handleSort = (key: SortKey) => {
		if (sortKey === key) {
			setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
		} else {
			setSortKey(key);
			setSortOrder('asc');
		}
	};

	// Pie chart data for analytics tab
	const typeTotals: { [type: string]: number } = {};
	invoices.forEach((inv) => {
		if (!typeTotals[inv.type]) typeTotals[inv.type] = 0;
		typeTotals[inv.type] += inv.amount;
	});
	const pieLabels = Object.keys(typeTotals);
	const pieData = Object.values(typeTotals);

	const pieChartData = {
		labels: pieLabels,
		datasets: [
			{
				data: pieData,
				backgroundColor: PIE_COLORS.slice(0, pieLabels.length),
				borderWidth: 2,
				borderColor: '#fff',
			},
		],
	};

	return (
		<CssVarsProvider theme={theme}>
			<CssBaseline />
								<Box
									sx={{
					display: 'flex',
					minHeight: '100vh',
					bgcolor: 'background.body',
					position: 'relative',
					overflow: 'hidden',
					color: '#fff',
				}}
			>
				{/* Background */}
				<Background />

				{/* Sidebar */}
				<Sidemenu />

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
					<Top title="Invoices" />

						<Box sx={{ pr: { xs: 2, md: 0 }, pl: { xs: 2, md: 0 } }}>
						{/* Tabs, Search, Add Button */}
						<Box
							sx={{
								display: 'flex',
								alignItems: 'center',
								bgcolor: 'transparent',
								height: 96,
								minHeight: 96,
								maxHeight: 96,
								position: 'relative',
							}}
						>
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
									variant={tab === '0' ? 'solid' : 'plain'}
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
											tab === '0'
												? 'var(--krona-accent-gradient)'
												: 'transparent',
											'&:hover': {
												backgroundColor:
													tab === '0'
														? 'var(--krona-accent-gradient-hover)'
														: 'rgba(255,255,255,0.08)',
											},
									}}
									onClick={() => setTab('0')}
									startDecorator={<ListIcon size={18} />}
								>
									List
								</Button>
								<Button
									variant={tab === '1' ? 'solid' : 'plain'}
									color="primary"
									sx={{
										fontWeight: 600,
										fontSize: 16,
										display: 'flex',
										alignItems: 'center',
										gap: '1',
										height: 40,
										minHeight: 40,
										maxHeight: 40,
										borderRadius: '100px',
										px: 2.5,
										color: '#fff',
										background:
											tab === '1'
												? 'var(--krona-accent-gradient)'
												: 'transparent',
											'&:hover': {
												backgroundColor:
													tab === '1'
														? 'var(--krona-accent-gradient-hover)'
														: 'rgba(255,255,255,0.08)',
											},
									}}
									onClick={() => setTab('1')}
									startDecorator={<BarChart3 size={18} />}
								>
									Analytics
								</Button>
							</Box>
							{/* Centered Search Bar */}
							<Box
								sx={{
									flex: 1,
									display: 'flex',
									justifyContent: { xs: 'stretch', md: 'center' },
								}}
							>
								<Input
									placeholder="Search invoices"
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
										'& input::placeholder': { color: 'rgba(255,255,255,0.64)' },
									}}
								/>
							</Box>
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
								onClick={() => handleOpenModal(null)}
							>
								Add New Invoice
							</Button>
						</Box>
						{/* Tab Panels */}
					</Box>
					<Box
						sx={{
							flex: 1,
							px: { xs: 2, md: 3 },
							height: '100%',
							overflow: 'auto',
						}}
					>
						{tab === '0' && (
							<Table
								borderAxis="xBetween"
								size="lg"
								sx={{
									borderRadius: '16px',
									background: 'transparent',
									boxShadow: 'none',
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
										{columns.map((col) => (
											<th
												key={col.key}
												style={{
													position: 'relative',
													width: col.key === 'name' ? '30%' : 'auto',
												}}
											>
												<Box
													sx={{
														display: 'inline-flex',
														alignItems: 'center',
														cursor: 'pointer',
														userSelect: 'none',
													}}
													onClick={() =>
														[
															'name',
															'type',
															'occurrence',
															'dueDate',
															'amount',
														].includes(col.key)
															? handleSort(col.key as SortKey)
															: undefined
													}
												>
													{col.label}
													{[
														'name',
														'type',
														'occurrence',
														'dueDate',
														'amount',
													].includes(col.key) && (
														<IconButton
															size="sm"
															variant="plain"
															sx={{
																ml: 0.5,
																p: 0,
																opacity: sortKey === col.key ? 1 : 0.3,
																transition: 'opacity 0.2s',
																color: '#fff',
															}}
															tabIndex={-1}
															onClick={(e) => {
																e.stopPropagation();
																handleSort(col.key as SortKey);
															}}
														>
															{sortKey === col.key ? (
																sortOrder === 'asc' ? (
																	<ChevronUp size={18} />
																) : (
																	<ChevronDown size={18} />
																)
															) : (
																<ChevronDown
																	size={18}
																	style={{ opacity: 0.5 }}
																/>
															)}
														</IconButton>
													)}
												</Box>
											</th>
										))}
									</tr>
								</thead>
								<tbody>
									{filteredInvoices.map((inv, idx) => (
										<tr key={inv.name + idx}>
											<td style={{ width: '30%' }}>{inv.name}</td>
											<td>
												<span style={{ fontSize: 20, marginRight: 8 }}>
													{inv.typeEmoji}
												</span>
												{inv.type}
											</td>
											<td>{inv.occurrence}</td>
											<td>
												{new Date(inv.dueDate).toLocaleDateString(undefined, {
													year: 'numeric',
													month: 'short',
													day: 'numeric',
												})}
											</td>
											<td>{getDurationLeft(inv.dueDate)}</td>
											<td>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'space-between',
													}}
												>
													<span style={{ fontWeight: 600 }}>
														${inv.amount.toFixed(2)}
													</span>
													<Dropdown>
														<IconButton
															size="sm"
															variant="plain"
															sx={{ color: '#fff', ml: 2 }}
															onClick={(e) => {
																setRowMenuAnchor(e.currentTarget);
																setRowMenuIdx(idx);
															}}
														>
															<MoreHorizontal size={22} />
														</IconButton>
														<Menu
															open={rowMenuIdx === idx}
															anchorEl={rowMenuAnchor}
															onClose={() => setRowMenuIdx(null)}
															placement="bottom-end"
														>
															<MenuItem
																onClick={() => {
																	handleOpenModal(idx);
																	setRowMenuIdx(null);
																}}
															>
																<Edit size={16} style={{ marginRight: 8 }} />
																Edit
															</MenuItem>
															<MenuItem
																color="danger"
																onClick={() => handleDeleteInvoice(idx)}
															>
																<Trash2 size={16} style={{ marginRight: 8 }} />
																Delete
															</MenuItem>
														</Menu>
													</Dropdown>
												</Box>
											</td>
										</tr>
									))}
								</tbody>
							</Table>
						)}
						{tab === '1' && (
							<Box
								sx={{
									display: 'flex',
									flexDirection: { xs: 'column', md: 'row' },
									alignItems: 'flex-start',
									justifyContent: 'center',
									gap: { xs: 3, md: 6 },
									height: '100%',
									minHeight: 320,
									py: { xs: 3, md: 6 },
								}}
							>
								{/* Pie Chart */}
								<Card
									sx={{
										width: { xs: '100%', md: 'auto' },
										minWidth: { md: 340 },
										minHeight: 340,
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										justifyContent: 'center',
										boxShadow: 'none',
										bgcolor: 'transparent',
										border: '1px solid rgba(255,255,255,0.24)',
									}}
								>
									<Box sx={{ width: '100%', px: 3, pt: 3 }}>
										<Typography
											level="h4"
											sx={{ fontWeight: 600, color: '#fff' }}
										>
											Expenses by Type
										</Typography>
									</Box>
									<CardContent
										sx={{
											width: { xs: 240, md: 280 },
											height: { xs: 240, md: 280 },
											p: 0,
										}}
									>
										<Pie
											data={pieChartData}
											options={{
												plugins: {
													legend: { display: false },
													tooltip: {
														callbacks: {
															label: function (context) {
																const label = context.label || '';
																const value = context.parsed || 0;
																const total = pieData.reduce(
																	(a, b) => a + b,
																	0,
																);
																const percent = total
																	? ((value / total) * 100).toFixed(1)
																	: 0;
																return `${label}: $${value} (${percent}%)`;
															},
														},
													},
												},
												cutout: '0%',
												responsive: true,
												maintainAspectRatio: false,
											}}
										/>
									</CardContent>
								</Card>
								<Card
									sx={{
										width: { xs: '100%', md: 'auto' },
										minWidth: { md: 220 },
										bgcolor: 'transparent',
										boxShadow: 'none',
										border: '1px solid rgba(255,255,255,0.24)',
										p: 2,
									}}
								>
									<Typography
										level="title-md"
										sx={{ mb: 2, fontWeight: 600, color: '#fff' }}
									>
										Type Legend
									</Typography>
									<Divider sx={{ mb: 1, bgcolor: 'rgba(255,255,255,0.24)' }} />
									<Box
										sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}
									>
										{pieLabels.map((type, idx) => (
											<Box
												key={type}
												sx={{
													display: 'flex',
													alignItems: 'center',
													gap: 1.5,
												}}
											>
												<Box
													sx={{
														width: 18,
														height: 18,
														borderRadius: '50%',
														backgroundColor:
															PIE_COLORS[idx % PIE_COLORS.length],
														border: '2px solid #fff',
													}}
												/>
												<Typography
													sx={{ fontWeight: 500, fontSize: 16, color: '#fff' }}
												>
													{type}
												</Typography>
												<Typography sx={{ ml: 'auto', color: '#fff' }}>
													${typeTotals[type].toFixed(2)}
												</Typography>
											</Box>
										))}
									</Box>
								</Card>
							</Box>
						)}
					</Box>
				</Box>

				{/* Add/Edit Invoice Modal */}
				<Modal open={modalOpen} onClose={() => setModalOpen(false)}>
					<ModalDialog sx={{ minWidth: 400, maxWidth: 500 }}>
						<Typography level="h4" sx={{ mb: 2, color: '#fff' }}>
							{modalEditIdx !== null ? 'Edit Invoice' : 'Add New Invoice'}
						</Typography>
						<FormControl sx={{ mb: 2 }}>
							<FormLabel sx={{ color: '#fff' }}>Invoice Name</FormLabel>
							<Input
								value={form.name}
								onChange={(e) =>
									setForm((f) => ({ ...f, name: e.target.value }))
								}
								placeholder="e.g. Netflix Subscription"
								required
								sx={{
									color: '#fff',
									'& input': { color: '#fff' },
									'& input::placeholder': { color: 'rgba(255,255,255,0.64)' },
								}}
							/>
						</FormControl>
						<FormControl sx={{ mb: 2 }}>
							<FormLabel sx={{ color: '#fff' }}>Type</FormLabel>
							<Input
								value={form.type}
								onChange={(e) =>
									setForm((f) => ({ ...f, type: e.target.value }))
								}
								placeholder="e.g. Entertainment"
								required
								sx={{
									color: '#fff',
									'& input': { color: '#fff' },
									'& input::placeholder': { color: 'rgba(255,255,255,0.64)' },
								}}
							/>
						</FormControl>
						<FormControl sx={{ mb: 2 }}>
							<FormLabel sx={{ color: '#fff' }}>Type Emoji</FormLabel>
							<Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
								{typeEmojis.map((emoji) => (
									<Button
										key={emoji}
										variant={form.typeEmoji === emoji ? 'solid' : 'outlined'}
										color="primary"
										size="sm"
										sx={{
											minWidth: 36,
											fontSize: 22,
											px: 0,
											color: '#fff',
										}}
										onClick={() => setForm((f) => ({ ...f, typeEmoji: emoji }))}
									>
										{emoji}
									</Button>
								))}
								<Input
									value={form.typeEmoji}
									onChange={(e) =>
										setForm((f) => ({ ...f, typeEmoji: e.target.value }))
									}
									placeholder="Or type emoji"
									sx={{
										width: 60,
										fontSize: 22,
										color: '#fff',
										'& input': { color: '#fff' },
									}}
								/>
							</Box>
						</FormControl>
						<FormControl sx={{ mb: 2 }}>
							<FormLabel sx={{ color: '#fff' }}>Occurrence</FormLabel>
							<select
								value={form.occurrence}
								onChange={(e) =>
									setForm((f) => ({ ...f, occurrence: e.target.value }))
								}
								style={{
									width: '100%',
									padding: '10px',
									borderRadius: 8,
									border: '1px solid #e0e0e0',
									fontSize: 16,
									color: '#fff',
									backgroundColor: 'transparent',
								}}
							>
								<option value="Monthly">Monthly</option>
								<option value="Yearly">Yearly</option>
								<option value="Once">Once</option>
								<option value="Weekly">Weekly</option>
								<option value="Daily">Daily</option>
							</select>
						</FormControl>
						<FormControl sx={{ mb: 2 }}>
							<FormLabel sx={{ color: '#fff' }}>Due Date</FormLabel>
							<Input
								type="date"
								value={form.dueDate}
								onChange={(e) =>
									setForm((f) => ({ ...f, dueDate: e.target.value }))
								}
								required
								sx={{
									color: '#fff',
									'& input': { color: '#fff' },
								}}
							/>
						</FormControl>
						<FormControl sx={{ mb: 2 }}>
							<FormLabel sx={{ color: '#fff' }}>Amount</FormLabel>
							<Input
								type="number"
								value={form.amount}
								onChange={(e) =>
									setForm((f) => ({
										...f,
										amount: Number(e.target.value),
									}))
								}
								required
								slotProps={{
									input: { min: 0 },
								}}
								sx={{
									color: '#fff',
									'& input': { color: '#fff' },
								}}
							/>
						</FormControl>
						<Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
							<Button
								variant="solid"
								color="primary"
								onClick={handleSaveInvoice}
								fullWidth
								sx={{ color: '#fff' }}
							>
								Save
							</Button>
							<Button
								variant="plain"
								color="neutral"
								onClick={() => setModalOpen(false)}
								fullWidth
								sx={{ color: '#fff' }}
							>
								Cancel
							</Button>
						</Box>
					</ModalDialog>
				</Modal>
			</Box>
		</CssVarsProvider>
	);
}

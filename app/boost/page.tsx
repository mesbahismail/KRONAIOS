'use client';

import * as React from 'react';
import { CssVarsProvider, extendTheme } from '@mui/joy/styles';
import CssBaseline from '@mui/joy/CssBaseline';
import Box from '@mui/joy/Box';
import Typography from '@mui/joy/Typography';
import Button from '@mui/joy/Button';
import Input from '@mui/joy/Input';
import IconButton from '@mui/joy/IconButton';
import { SendHorizontal, Sparkles } from 'lucide-react';

import Sidemenu from '@/components/Sidemenu';
import Background from '@/components/Background';
import Top from '@/components/Top';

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
			},
		},
	},
	fontFamily: {
		display: 'Poppins, sans-serif',
		body: 'Poppins, sans-serif',
	},
});

// --- Krona SVG Logo as React component ---
function KronaLogo() {
	return (
		<Box
			sx={{
				p: '16px',
				borderRadius: '50%',
				background: 'linear-gradient(135deg, #6366f1 0%, #534FFF 100%)',
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			<svg
				width="48"
				height="48"
				viewBox="0 0 44 44"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
			>
				<g>
					<path
						d="M35.6367 21.7133C35.6391 21.7133 35.641 21.7153 35.641 21.7177C35.641 21.7201 35.643 21.7221 35.6454 21.7221H42.4146C43.4032 21.7221 43.7923 20.4406 42.9706 19.8909L35.7179 15.0396C35.7117 15.0355 35.708 15.0285 35.708 15.0211V15.0149C35.708 14.9998 35.6911 14.9908 35.6785 14.9992L35.6751 15.0015C35.6708 15.0044 35.6652 15.0044 35.6609 15.0015C35.6524 14.9958 35.641 15.0019 35.641 15.0121V15.0162C35.641 15.0212 35.6386 15.0259 35.6344 15.0287L28.3785 19.8822C27.5567 20.4318 27.9458 21.7133 28.9345 21.7133H35.6367Z"
						fill="white"
					/>
					<path
						d="M31.5607 11.863C31.5624 11.8613 31.5652 11.8613 31.5669 11.863C31.5686 11.8647 31.5714 11.8647 31.5731 11.863L36.3596 7.0764C37.0586 6.37735 36.4276 5.19603 35.4579 5.38841L26.8989 7.08648C26.8916 7.08792 26.8841 7.08564 26.8789 7.08041L26.8746 7.07608C26.8639 7.06539 26.8456 7.07095 26.8427 7.08578L26.8419 7.08978C26.8409 7.09486 26.8369 7.09883 26.8319 7.09985C26.8218 7.10187 26.8181 7.11424 26.8253 7.12145L26.8282 7.12426C26.8317 7.12778 26.8332 7.13283 26.8323 7.13772L25.1334 15.7005C24.9411 16.6702 26.1224 17.3013 26.8214 16.6022L31.5607 11.863Z"
						fill="white"
					/>
					<path
						d="M31.5493 31.565C31.551 31.5667 31.551 31.5695 31.5493 31.5712C31.5476 31.5729 31.5476 31.5756 31.5493 31.5773L36.3359 36.3639C37.0349 37.063 38.2163 36.4319 38.0239 35.4622L36.3258 26.9032C36.3244 26.8959 36.3266 26.8884 36.3319 26.8832L36.3362 26.8788C36.3469 26.8682 36.3413 26.8499 36.3265 26.8469L36.3225 26.8462C36.3174 26.8452 36.3135 26.8412 36.3124 26.8361C36.3104 26.8261 36.2981 26.8224 36.2908 26.8296L36.288 26.8324C36.2845 26.836 36.2795 26.8375 36.2746 26.8365L27.7118 25.1377C26.7421 24.9453 26.111 26.1267 26.8101 26.8257L31.5493 31.565Z"
						fill="white"
					/>
					<path
						d="M28.371 35.7178C28.3751 35.7117 28.382 35.708 28.3894 35.708H28.3956C28.4107 35.708 28.4197 35.6911 28.4113 35.6786L28.409 35.6751C28.4061 35.6708 28.4061 35.6652 28.409 35.6609C28.4146 35.6525 28.4086 35.6411 28.3984 35.6411H28.3943C28.3893 35.6411 28.3846 35.6386 28.3819 35.6344L23.5284 28.3785C22.9787 27.5567 21.6972 27.9458 21.6972 28.9344V35.6367C21.6972 35.6391 21.6952 35.6411 21.6928 35.6411C21.6904 35.6411 21.6884 35.643 21.6884 35.6455V42.4146C21.6884 43.4032 22.97 43.7923 23.5196 42.9706L28.371 35.7178Z"
						fill="white"
					/>
					<path
						d="M14.9944 7.74131C14.9973 7.74561 14.9973 7.75122 14.9944 7.75552C14.9887 7.764 14.9948 7.77538 15.005 7.77538H15.0091C15.014 7.77538 15.0187 7.77787 15.0215 7.78201L19.875 15.038C20.4246 15.8597 21.7062 15.4706 21.7062 14.482V7.77976C21.7062 7.77734 21.7081 7.77538 21.7105 7.77538C21.713 7.77538 21.7149 7.77342 21.7149 7.771V1.00185C21.7149 0.0132369 20.4334 -0.375865 19.8837 0.445863L15.0324 7.69863C15.0283 7.70478 15.0213 7.70848 15.0139 7.70848H15.0078C14.9926 7.70848 14.9836 7.72535 14.9921 7.7379L14.9944 7.74131Z"
						fill="white"
					/>
					<path
						d="M7.08135 16.5226C7.08279 16.5298 7.08051 16.5374 7.07528 16.5426L7.07099 16.5469C7.06028 16.5576 7.06584 16.5759 7.0807 16.5789L7.08476 16.5797C7.08982 16.5807 7.09377 16.5846 7.09478 16.5897C7.09678 16.5997 7.1091 16.6034 7.1163 16.5962L7.11914 16.5934C7.12266 16.5899 7.1277 16.5883 7.13257 16.5893L15.6954 18.2881C16.6651 18.4804 17.2961 17.2991 16.5971 16.6001L11.8579 11.8609C11.8562 11.8592 11.8561 11.8564 11.8579 11.8546C11.8596 11.8529 11.8596 11.8501 11.8578 11.8484L7.07133 7.06192C6.37228 6.36287 5.19096 6.99391 5.38334 7.96362L7.08135 16.5226Z"
						fill="white"
					/>
					<path
						d="M16.5182 36.3308C16.5255 36.3294 16.533 36.3317 16.5382 36.3369L16.5426 36.3412C16.5533 36.3519 16.5716 36.3463 16.5745 36.3315L16.5753 36.3275C16.5763 36.3224 16.5803 36.3184 16.5853 36.3174C16.5953 36.3154 16.5991 36.3031 16.5919 36.2959L16.589 36.293C16.5855 36.2895 16.5839 36.2844 16.5849 36.2795L18.2837 27.7168C18.4761 26.7471 17.2947 26.116 16.5957 26.8151L11.8564 31.5543C11.8547 31.556 11.852 31.556 11.8503 31.5543C11.8486 31.5526 11.8459 31.5526 11.8442 31.5543L7.05762 36.3408C6.35857 37.0399 6.98961 38.2212 7.95932 38.0288L16.5182 36.3308Z"
						fill="white"
					/>
					<path
						d="M7.69856 28.3781C7.70473 28.3822 7.70844 28.3892 7.70844 28.3966V28.4028C7.70844 28.4179 7.72533 28.4269 7.73792 28.4185L7.74135 28.4162C7.74565 28.4133 7.75126 28.4133 7.75555 28.4162C7.76403 28.4219 7.77542 28.4158 7.77542 28.4056V28.4015C7.77542 28.3965 7.77791 28.3918 7.78206 28.389L15.038 23.5356C15.8597 22.9859 15.4706 21.7044 14.482 21.7044H7.77979C7.77738 21.7044 7.77542 21.7024 7.77542 21.7C7.77542 21.6976 7.77346 21.6956 7.77104 21.6956H1.00184C0.0132335 21.6956 -0.375863 22.9771 0.445864 23.5268L7.69856 28.3781Z"
						fill="white"
					/>
				</g>
			</svg>
		</Box>
	);
}

type Message = {
	role: 'user' | 'assistant';
	content: string;
};

const SUGGESTED_PROMPTS = [
	'How can I improve my focus today?',
	'Give me tips for better time management',
	'Help me prioritize my tasks',
	"What's the best way to take breaks?",
	'How do I overcome procrastination?',
	'Suggest a productivity routine for me',
];

export default function BoostPage() {
	const [messages, setMessages] = React.useState<Message[]>([]);
	const [input, setInput] = React.useState('');
	const [loading, setLoading] = React.useState(false);
	const [showSuggestions, setShowSuggestions] = React.useState(true);
	const messagesEndRef = React.useRef<HTMLDivElement>(null);

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
	};

	React.useEffect(() => {
		scrollToBottom();
	}, [messages]);

	const sendMessage = async (messageText: string) => {
		if (!messageText.trim()) return;

		setShowSuggestions(false);
		const userMessage: Message = { role: 'user', content: messageText };
		setMessages((prev) => [...prev, userMessage]);
		setInput('');
		setLoading(true);

		try {
			const response = await fetch('/api/chat', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					messages: [...messages, userMessage].map((m) => ({
						role: m.role,
						content: m.content,
					})),
				}),
			});

			if (!response.ok) {
				throw new Error('Failed to get response');
			}

			const data = await response.json();
			const assistantMessage: Message = {
				role: 'assistant',
				content: data.reply,
			};
			setMessages((prev) => [...prev, assistantMessage]);
		} catch (error) {
			console.error('Error:', error);
			setMessages((prev) => [
				...prev,
				{
					role: 'assistant',
					content: 'Error contacting OpenAI.',
				},
			]);
		} finally {
			setLoading(false);
		}
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		sendMessage(input);
	};

	const handleSuggestionClick = (suggestion: string) => {
		sendMessage(suggestion);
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
				}}
			>
				<Background />
				<Sidemenu />
				<Box
					sx={{
						flex: 1,
						display: 'flex',
						flexDirection: 'column',
						position: 'relative',
						zIndex: 1,
					}}
				>
					<Top title="Boost" />

					{/* Chat Container */}
					<Box
						sx={{
							flex: 1,
							display: 'flex',
							flexDirection: 'column',
							overflow: 'hidden',
							p: { xs: 2, md: 3 },
						}}
					>
						{/* Messages Area */}
						<Box
							sx={{
								flex: 1,
								overflowY: 'auto',
								display: 'flex',
								flexDirection: 'column',
								gap: 2,
								mb: 2,
							}}
						>
							{messages.length === 0 && showSuggestions ? (
								<Box
									sx={{
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										justifyContent: 'center',
										height: '100%',
										gap: 3,
									}}
								>
									<KronaLogo />
									<Typography
										level="h2"
										sx={{ color: '#fff', fontWeight: 700, textAlign: 'center' }}
									>
										How can I boost your productivity?
									</Typography>
									<Typography
										level="body-lg"
										sx={{
											color: 'rgba(255,255,255,0.7)',
											textAlign: 'center',
											maxWidth: 500,
										}}
									>
										Ask me anything about focus, time management, or
										productivity. The more you use me, the better I get.
									</Typography>

									{/* Suggestion Chips */}
									<Box
										sx={{
											display: 'flex',
											flexWrap: 'wrap',
											gap: 2,
											justifyContent: 'center',
											maxWidth: 700,
											mt: 2,
										}}
									>
										{SUGGESTED_PROMPTS.map((prompt, idx) => (
											<Button
												key={idx}
												variant="outlined"
												color="neutral"
												startDecorator={<Sparkles size={16} />}
												onClick={() => handleSuggestionClick(prompt)}
												sx={{
													borderRadius: '20px',
													borderColor: 'rgba(255, 255, 255, 0.24)',
													color: '#fff',
													px: 2.5,
													py: 1,
													fontSize: 14,
													fontWeight: 500,
													textTransform: 'none',
													'&:hover': {
														borderColor: 'rgba(255, 255, 255, 0.48)',
														bgcolor: 'rgba(255, 255, 255, 0.08)',
													},
												}}
											>
												{prompt}
											</Button>
										))}
									</Box>
								</Box>
							) : (
								<>
									{messages.map((msg, idx) => (
										<Box
											key={idx}
											sx={{
												display: 'flex',
												justifyContent:
													msg.role === 'user' ? 'flex-end' : 'flex-start',
											}}
										>
											<Box
												sx={{
													maxWidth: { xs: '85%', md: '70%' },
													p: 2,
													borderRadius: '16px',
													bgcolor:
														msg.role === 'user'
															? '#6366f1'
															: 'rgba(255, 255, 255, 0.08)',
													color: '#fff',
												}}
											>
												<Typography level="body-md">{msg.content}</Typography>
											</Box>
										</Box>
									))}
									{loading && (
										<Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
											<Box
												sx={{
													maxWidth: { xs: '85%', md: '70%' },
													p: 2,
													borderRadius: '16px',
													bgcolor: 'rgba(255, 255, 255, 0.08)',
													color: '#fff',
												}}
											>
												<Typography level="body-md">Thinking...</Typography>
											</Box>
										</Box>
									)}
									<div ref={messagesEndRef} />
								</>
							)}
						</Box>

						{/* Input Area */}
						<Box
							component="form"
							onSubmit={handleSubmit}
							sx={{
								display: 'flex',
								gap: 1,
								p: 2,
								borderRadius: '24px',
								bgcolor: 'rgba(255, 255, 255, 0.08)',
								backdropFilter: 'blur(10px)',
							}}
						>
							<Input
								placeholder="Ask me anything..."
								value={input}
								onChange={(e) => setInput(e.target.value)}
								disabled={loading}
								sx={{
									flex: 1,
									border: 'none',
									bgcolor: 'transparent',
									color: '#fff',
									fontSize: 16,
									'& input': { color: '#fff' },
									'& input::placeholder': { color: 'rgba(255,255,255,0.5)' },
									'--Input-focusedThickness': '0px',
								}}
							/>
							<IconButton
								type="submit"
								disabled={loading || !input.trim()}
								sx={{
									bgcolor: '#6366f1',
									color: '#fff',
									borderRadius: '50%',
									'&:hover': { bgcolor: '#534FFF' },
									'&:disabled': {
										bgcolor: 'rgba(99, 102, 241, 0.3)',
										color: 'rgba(255,255,255,0.3)',
									},
								}}
							>
								<SendHorizontal size={20} />
							</IconButton>
						</Box>
					</Box>
				</Box>
			</Box>
		</CssVarsProvider>
	);
}

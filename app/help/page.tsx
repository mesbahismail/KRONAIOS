import Background from '@/components/Background';
import Top from '@/components/Top';
import HelpRequestForm from '@/components/help/HelpRequestForm';
import HelpVideosPanel from '@/components/help/HelpVideosPanel';

const faqs = [
	{
		question: 'How do I start a focus session?',
		answer:
			'Open your dashboard from Home, pick Work or a break mode, and press Start. Sessions are tracked automatically.',
	},
	{
		question: 'How do I edit my profile details?',
		answer:
			'Use the profile avatar (top right), or open the mobile menu and choose Profile.',
	},
	{
		question: 'Where can I update account and password settings?',
		answer:
			'Open Settings from your profile menu for name and email. To change your password, go to Settings → Account → Change password.',
	},
];

export default function HelpPage() {
	return (
		<div className="relative min-h-screen overflow-x-hidden">
			<Background />
			{/* width:auto so page-gap margins don’t get clipped off the right */}
			<div className="krona-main-content relative z-[1] min-w-0 !w-auto max-w-none overflow-x-hidden">
				<Top title="Help" />

				<div className="w-full min-w-0 pt-4 pb-8 text-center sm:pt-5 sm:pb-10">
					<h1 className="text-[34px] font-semibold leading-tight text-[var(--krona-text)]">
						Help Center
					</h1>
					<p className="mx-auto mt-2 max-w-xl text-[16px] text-[var(--krona-text-muted)]">
						FAQs and a support request form for anything you need help with.
					</p>
				</div>

				<div className="w-full min-w-0 pb-10 pt-2 text-[var(--krona-text)]">
					<div className="grid min-w-0 grid-cols-1 gap-7 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)] lg:items-start lg:gap-7">
						<div className="flex min-w-0 flex-col gap-7">
							<section className="rounded-[20px] border border-[var(--krona-surface-border)] bg-[var(--krona-widget-bg)] p-5 backdrop-blur-[20px] backdrop-saturate-150">
								<h2 className="text-xl font-semibold">FAQs</h2>
								<div className="mt-4 space-y-3">
									{faqs.map((item) => (
										<div
											key={item.question}
											className="rounded-lg border border-white/10 p-3"
										>
											<p className="font-medium">{item.question}</p>
											<p className="mt-1 break-words text-sm text-[var(--krona-text-muted)]">
												{item.answer}
											</p>
										</div>
									))}
								</div>
							</section>

							<section className="min-w-0 rounded-[20px] border border-[var(--krona-surface-border)] bg-[var(--krona-widget-bg)] p-5 backdrop-blur-[20px] backdrop-saturate-150">
								<h2 className="text-xl font-semibold">Send Help Request</h2>
								<p className="mt-1 text-sm text-[var(--krona-text-muted)]">
									Describe your issue and our team can review it.
								</p>
								<HelpRequestForm />
							</section>
						</div>

						<div className="min-w-0 lg:sticky lg:top-24">
							<HelpVideosPanel />
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

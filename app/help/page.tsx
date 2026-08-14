import Background from '@/components/Background';
import Top from '@/components/Top';
import HelpFaqsPanel from '@/components/help/HelpFaqsPanel';
import HelpRequestForm from '@/components/help/HelpRequestForm';
import HelpVideosPanel from '@/components/help/HelpVideosPanel';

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
							<HelpFaqsPanel />

							<section className="min-w-0 rounded-[24px] border border-[var(--krona-surface-border)] bg-[var(--krona-widget-bg)] p-5 backdrop-blur-[20px] backdrop-saturate-150">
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

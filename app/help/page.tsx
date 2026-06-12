import Background from '@/components/Background';
import Top from '@/components/Top';
import { kronaPlaceholders } from '@/lib/kronaPlaceholders';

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
		<div className="relative min-h-screen">
			<Background />
			<div className="krona-main-content relative z-[1]">
				<Top title="Help" />

				<div className="mx-auto max-w-3xl px-4 pb-10 text-white sm:px-6">
					<h1 className="text-3xl font-semibold">Help Center</h1>
					<p className="mt-2 text-sm text-white/70">
						FAQs, support request form, and quick guidance resources.
					</p>

					<section className="mt-6 rounded-xl border border-white/15 bg-black/20 p-5 backdrop-blur-md">
						<h2 className="text-xl font-semibold">FAQs</h2>
						<div className="mt-4 space-y-3">
							{faqs.map((item) => (
								<div key={item.question} className="rounded-lg border border-white/10 p-3">
									<p className="font-medium">{item.question}</p>
									<p className="mt-1 text-sm text-white/75">{item.answer}</p>
								</div>
							))}
						</div>
					</section>

					<section className="mt-5 rounded-xl border border-white/15 bg-black/20 p-5 backdrop-blur-md">
						<h2 className="text-xl font-semibold">Send Help Request</h2>
						<p className="mt-1 text-sm text-white/75">
							Describe your issue and our team can review it.
						</p>
						<form className="mt-4 space-y-3">
							<input
								type="text"
								placeholder={kronaPlaceholders.help.subject}
								className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
							/>
							<textarea
								rows={4}
								placeholder={kronaPlaceholders.help.message}
								className="w-full rounded-md border border-white/20 bg-black/25 px-3 py-2 text-white outline-none focus:border-white/40"
							/>
							<button
								type="button"
								className="inline-flex rounded-md bg-white px-4 py-2 text-sm font-medium text-black transition hover:bg-white/90"
							>
								Submit request
							</button>
						</form>
					</section>

					<section className="mt-5 rounded-xl border border-white/15 bg-black/20 p-5 backdrop-blur-md">
						<h2 className="text-xl font-semibold">Guided Videos</h2>
						<p className="mt-1 text-sm text-white/75">
							Add your tutorial video links here for onboarding and feature walkthroughs.
						</p>
						<div className="mt-3 grid gap-3 sm:grid-cols-2">
							<a
								href="#"
								className="rounded-lg border border-white/10 p-3 text-sm hover:border-white/30"
							>
								Getting started video
							</a>
							<a
								href="#"
								className="rounded-lg border border-white/10 p-3 text-sm hover:border-white/30"
							>
								Profile and settings walkthrough
							</a>
						</div>
					</section>
				</div>
							</div>
		</div>
	);
}

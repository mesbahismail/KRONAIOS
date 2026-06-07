'use client';

import LegalDocumentPage from '@/components/krona-marketing/LegalDocumentPage';
import {
	LEGAL_COMPANY_NAME,
	LEGAL_SUPPORT_EMAIL,
	LEGAL_WEBSITE_URL,
} from '@/lib/legal';

export default function TermsPage() {
	return (
		<LegalDocumentPage
			title="Terms of Service"
			subtitle={`These Terms govern your access to and use of ${LEGAL_COMPANY_NAME}, an all-in-one productivity workspace for freelancers and creators.`}
			sections={[
				{
					title: '1. Agreement to these Terms',
					body: (
						<>
							<p>
								By creating an account, starting a free trial, or using Krona, you
								agree to these Terms of Service and our{' '}
								<a href="/privacy">Privacy Policy</a>. If you do not agree, do not
								use the service.
							</p>
							<p>
								Krona is provided at {LEGAL_WEBSITE_URL} and includes features such
								as task and project management, focus timers, routines, notes,
								reminders, invoices, performance insights, and optional AI-assisted
								productivity guidance.
							</p>
						</>
					),
				},
				{
					title: '2. Eligibility and accounts',
					body: (
						<>
							<p>
								You must be at least 16 years old and able to form a binding
								contract to use Krona. You are responsible for keeping your login
								credentials secure and for all activity under your account.
							</p>
							<p>
								Provide accurate account information and keep your profile up to
								date. Notify us promptly at{' '}
								<a href={`mailto:${LEGAL_SUPPORT_EMAIL}`}>{LEGAL_SUPPORT_EMAIL}</a>{' '}
								if you suspect unauthorized access.
							</p>
						</>
					),
				},
				{
					title: '3. Subscriptions, trials, and billing',
					body: (
						<>
							<p>
								Krona is offered as a paid subscription with a{' '}
								<strong>7-day free trial</strong> unless stated otherwise at
								checkout. During the trial you receive full workspace access. You
								will not be charged until the trial ends if you do not cancel
								before then.
							</p>
							<p>
								Payments are processed by{' '}
								<a
									href="https://www.lemonsqueezy.com"
									target="_blank"
									rel="noopener noreferrer"
								>
									Lemon Squeezy
								</a>
								, our merchant of record. By subscribing, you also agree to
								applicable payment and tax terms presented at checkout.
							</p>
							<p>
								Subscriptions renew automatically each billing period until
								cancelled. You may cancel anytime through your Lemon Squeezy
								customer portal or by contacting support. Cancellation stops future
								charges; access generally continues until the end of the current
								paid period. See our{' '}
								<a href="/refund">Refund Policy</a> for refund eligibility.
							</p>
						</>
					),
				},
				{
					title: '4. Acceptable use',
					body: (
						<ul>
							<li>
								Use Krona only for lawful purposes and in compliance with these
								Terms.
							</li>
							<li>
								Do not attempt to reverse engineer, scrape, overload, or disrupt
								the service or its infrastructure.
							</li>
							<li>
								Do not upload unlawful, infringing, harassing, or malicious content.
							</li>
							<li>
								Do not use Krona to store highly sensitive regulated data (such as
								medical records or payment card numbers) unless you have
								independently assessed suitability.
							</li>
							<li>
								Do not share account access in a way that violates your
								subscription or compromises security.
							</li>
						</ul>
					),
				},
				{
					title: '5. Your content and data',
					body: (
						<>
							<p>
								You retain ownership of the tasks, projects, notes, invoices, and
								other content you create in Krona. You grant us a limited license to
								host, process, and display that content solely to operate and
								improve the service.
							</p>
							<p>
								You are responsible for the accuracy of business records you keep
								in Krona, including invoices and time tracking. Krona is a
								productivity tool, not legal, tax, or accounting advice.
							</p>
						</>
					),
				},
				{
					title: '6. AI features',
					body: (
						<p>
							Some Krona features may use automated or AI-assisted suggestions for
							planning, reflection, or productivity coaching. Outputs are provided
							for informational purposes only and may be incomplete or inaccurate.
							You are responsible for reviewing AI-generated guidance before acting
							on it, especially for client work, billing, or compliance decisions.
						</p>
					),
				},
				{
					title: '7. Intellectual property',
					body: (
						<p>
							Krona, including its software, design, branding, and documentation, is
							owned by {LEGAL_COMPANY_NAME} and protected by intellectual property
							laws. These Terms do not grant you any rights to our trademarks or
							source code except the limited right to use the service as intended.
						</p>
					),
				},
				{
					title: '8. Service availability and changes',
					body: (
						<>
							<p>
								We strive to keep Krona reliable, but the service is provided on an
								&quot;as is&quot; and &quot;as available&quot; basis. We may modify,
								suspend, or discontinue features with reasonable notice when
								practical.
							</p>
							<p>
								We may update these Terms from time to time. Material changes will
								be posted on this page with an updated effective date. Continued use
								after changes take effect constitutes acceptance.
							</p>
						</>
					),
				},
				{
					title: '9. Disclaimer and limitation of liability',
					body: (
						<>
							<p>
								To the fullest extent permitted by law, Krona is provided without
								warranties of any kind, whether express or implied. We do not
								guarantee uninterrupted access, error-free operation, or specific
								business outcomes from using the app.
							</p>
							<p>
								To the extent permitted by law, {LEGAL_COMPANY_NAME} and its
								affiliates will not be liable for indirect, incidental, special,
								consequential, or punitive damages, or for lost profits, data, or
								goodwill. Our total liability for any claim relating to the service
								is limited to the amount you paid us for Krona in the twelve (12)
								months before the event giving rise to the claim.
							</p>
						</>
					),
				},
				{
					title: '10. Termination',
					body: (
						<p>
							You may stop using Krona at any time and cancel your subscription as
							described above. We may suspend or terminate access if you materially
							breach these Terms or if required for security, legal, or operational
							reasons. Upon termination, your right to use the service ends, subject
							to any data retention described in our Privacy Policy.
						</p>
					),
				},
				{
					title: '11. Contact',
					body: (
						<p>
							For questions about these Terms, contact{' '}
							<a href={`mailto:${LEGAL_SUPPORT_EMAIL}`}>{LEGAL_SUPPORT_EMAIL}</a>.
						</p>
					),
				},
			]}
		/>
	);
}

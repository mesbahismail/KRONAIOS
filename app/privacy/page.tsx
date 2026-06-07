'use client';

import LegalDocumentPage from '@/components/krona-marketing/LegalDocumentPage';
import {
	LEGAL_COMPANY_NAME,
	LEGAL_SUPPORT_EMAIL,
	LEGAL_WEBSITE_URL,
} from '@/lib/legal';

export default function PrivacyPage() {
	return (
		<LegalDocumentPage
			title="Privacy Policy"
			subtitle={`This Privacy Policy explains how ${LEGAL_COMPANY_NAME} collects, uses, and protects information when you use our freelance productivity workspace.`}
			sections={[
				{
					title: '1. Who we are',
					body: (
						<p>
							Krona ({LEGAL_WEBSITE_URL}) is operated by {LEGAL_COMPANY_NAME}. For
							privacy questions or requests, contact{' '}
							<a href={`mailto:${LEGAL_SUPPORT_EMAIL}`}>{LEGAL_SUPPORT_EMAIL}</a>.
						</p>
					),
				},
				{
					title: '2. Information we collect',
					body: (
						<>
							<p>We collect information in these categories:</p>
							<ul>
								<li>
									<strong>Account information:</strong> email address, authentication
									identifiers, and profile details you provide (such as name and
									birthday when completing your profile).
								</li>
								<li>
									<strong>Workspace content:</strong> tasks, projects, notes,
									reminders, routines, invoices, time-tracking data, performance
									metrics, and settings you create or store in Krona.
								</li>
								<li>
									<strong>Usage and device data:</strong> app interactions, feature
									usage, session timestamps, browser type, and technical logs needed
									to secure and operate the service.
								</li>
								<li>
									<strong>Payment-related information:</strong> subscription status,
									trial dates, and billing identifiers. Payment card details are
									collected and processed by Lemon Squeezy, not stored directly by
									Krona.
								</li>
								<li>
									<strong>Communications:</strong> messages you send to support or
									through contact forms.
								</li>
							</ul>
						</>
					),
				},
				{
					title: '3. How we collect information',
					body: (
						<ul>
							<li>When you sign up, sign in, or update your profile.</li>
							<li>When you use Krona features (timer, tasks, invoices, etc.).</li>
							<li>
								Through third-party sign-in providers such as Google OAuth, according
								to the permissions you approve.
							</li>
							<li>
								Through cookies and similar technologies that keep you signed in and
								remember preferences.
							</li>
							<li>
								From Lemon Squeezy webhooks and customer records related to your
								subscription.
							</li>
						</ul>
					),
				},
				{
					title: '4. How we use information',
					body: (
						<ul>
							<li>Provide, maintain, and personalize the Krona workspace.</li>
							<li>Authenticate users and protect accounts from abuse.</li>
							<li>Process subscriptions, trials, and billing status.</li>
							<li>Generate performance summaries and productivity insights.</li>
							<li>
								Operate optional AI-assisted coaching features based on your in-app
								activity and inputs.
							</li>
							<li>Respond to support requests and improve the product.</li>
							<li>Comply with legal obligations and enforce our Terms.</li>
						</ul>
					),
				},
				{
					title: '5. Legal bases (EEA/UK users)',
					body: (
						<p>
							Where GDPR or similar laws apply, we process personal data based on:
							performance of our contract with you (providing the service), our
							legitimate interests (security, analytics, product improvement), your
							consent where required (such as certain optional features), and legal
							obligations.
						</p>
					),
				},
				{
					title: '6. How we share information',
					body: (
						<>
							<p>We do not sell your personal information. We share data only with:</p>
							<ul>
								<li>
									<strong>Service providers</strong> that help us run Krona, including
									Supabase (authentication and database hosting), Lemon Squeezy
									(payments and subscription management), and infrastructure /
									analytics vendors bound by confidentiality obligations.
								</li>
								<li>
									<strong>Legal and safety recipients</strong> when required by law,
									court order, or to protect rights, safety, and security.
								</li>
								<li>
									<strong>Business transfers</strong> in connection with a merger,
									acquisition, or asset sale, subject to continued protection of your
									data.
								</li>
							</ul>
						</>
					),
				},
				{
					title: '7. Data retention',
					body: (
						<p>
							We retain account and workspace data while your account is active and as
							needed to provide the service. If you delete your account or request
							deletion, we will remove or anonymize personal data within a reasonable
							period, except where retention is required for billing records, dispute
							resolution, security, or legal compliance.
						</p>
					),
				},
				{
					title: '8. Security',
					body: (
						<p>
							We use administrative, technical, and organizational safeguards
							appropriate for a cloud productivity application, including encrypted
							connections and access controls. No method of transmission or storage is
							100% secure; please use a strong password and protect your credentials.
						</p>
					),
				},
				{
					title: '9. Your rights and choices',
					body: (
						<ul>
							<li>Access, correct, or export your workspace data from within the app.</li>
							<li>Update profile and notification preferences in Settings.</li>
							<li>Cancel your subscription through Lemon Squeezy at any time.</li>
							<li>
								Request access, correction, deletion, or restriction of personal data
								by emailing {LEGAL_SUPPORT_EMAIL}.
							</li>
							<li>
								Where applicable, lodge a complaint with your local data protection
								authority.
							</li>
						</ul>
					),
				},
				{
					title: '10. International transfers',
					body: (
						<p>
							Krona may process data in countries other than where you live. When we
							transfer personal data internationally, we use appropriate safeguards
							such as standard contractual clauses or equivalent mechanisms where
							required.
						</p>
					),
				},
				{
					title: '11. Children',
					body: (
						<p>
							Krona is not directed to children under 16, and we do not knowingly
							collect personal information from them. Contact us if you believe a child
							has provided us data so we can delete it.
						</p>
					),
				},
				{
					title: '12. Changes to this policy',
					body: (
						<p>
							We may update this Privacy Policy from time to time. We will post the
							revised version on this page and update the effective date. Material
							changes may also be communicated by email or in-app notice where
							appropriate.
						</p>
					),
				},
			]}
		/>
	);
}

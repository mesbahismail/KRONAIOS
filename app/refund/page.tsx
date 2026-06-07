'use client';

import LegalDocumentPage from '@/components/krona-marketing/LegalDocumentPage';
import {
	LEGAL_COMPANY_NAME,
	LEGAL_SUPPORT_EMAIL,
} from '@/lib/legal';

export default function RefundPage() {
	return (
		<LegalDocumentPage
			title="Refund Policy"
			subtitle={`This Refund Policy explains how billing, cancellations, and refunds work for your ${LEGAL_COMPANY_NAME} subscription.`}
			sections={[
				{
					title: '1. Overview',
					body: (
						<p>
							Krona is a subscription-based productivity workspace. Payments are
							handled securely by{' '}
							<a
								href="https://www.lemonsqueezy.com"
								target="_blank"
								rel="noopener noreferrer"
							>
								Lemon Squeezy
							</a>
							, which acts as our merchant of record. This policy describes how
							trials, renewals, cancellations, and refunds are managed.
						</p>
					),
				},
				{
					title: '2. Free trial',
					body: (
						<>
							<p>
								New subscribers receive a <strong>7-day free trial</strong> with
								full access to the Krona workspace. You may cancel before the trial
								ends to avoid being charged.
							</p>
							<p>
								If you cancel during the trial, your subscription will not convert to
								a paid plan and you will not be billed for that trial period.
							</p>
						</>
					),
				},
				{
					title: '3. Subscriptions and renewals',
					body: (
						<ul>
							<li>
								After the trial, your subscription renews automatically each billing
								cycle (monthly or yearly, depending on the plan you selected at
								checkout) unless you cancel.
							</li>
							<li>
								The price, billing interval, and currency shown at checkout apply to
								your subscription.
							</li>
							<li>
								You are responsible for keeping your payment method current through
								your Lemon Squeezy customer account.
							</li>
						</ul>
					),
				},
				{
					title: '4. Cancellation',
					body: (
						<>
							<p>
								You may cancel your subscription at any time from your Lemon Squeezy
								customer portal (linked from your receipt or account emails) or by
								contacting{' '}
								<a href={`mailto:${LEGAL_SUPPORT_EMAIL}`}>{LEGAL_SUPPORT_EMAIL}</a>.
							</p>
							<p>
								Cancellation stops future renewals. You will generally keep access
								to Krona until the end of your current paid billing period or trial
								period, after which your account may lose paid access until you
								resubscribe.
							</p>
						</>
					),
				},
				{
					title: '5. Refund eligibility',
					body: (
						<>
							<p>We want you to be confident using Krona. Refunds are handled as follows:</p>
							<ul>
								<li>
									<strong>Trial period:</strong> Cancel before the trial ends and you
									will not be charged. No refund is needed because no payment was
									taken.
								</li>
								<li>
									<strong>First paid charge:</strong> If you are unsatisfied with
									Krona, contact us within <strong>14 days</strong> of your first
									paid subscription charge and we will review a full refund request.
								</li>
								<li>
									<strong>Renewals:</strong> Subscription renewals are generally
									non-refundable because the service remains available for the full
									billing period. We may make exceptions for duplicate charges,
									verified technical issues that prevented meaningful use, or other
									cases at our discretion.
								</li>
								<li>
									<strong>Chargebacks:</strong> Please contact us before initiating a
									payment dispute so we can resolve the issue quickly.
								</li>
							</ul>
						</>
					),
				},
				{
					title: '6. How to request a refund',
					body: (
						<>
							<p>Email {LEGAL_SUPPORT_EMAIL} with:</p>
							<ul>
								<li>The email address associated with your Krona account</li>
								<li>Your Lemon Squeezy order or subscription reference (if available)</li>
								<li>The reason for your request</li>
								<li>The date of the charge you are asking about</li>
							</ul>
							<p>
								We aim to respond within 3–5 business days. Approved refunds are
								processed through Lemon Squeezy back to your original payment method.
								Timing may vary depending on your bank or card issuer.
							</p>
						</>
					),
				},
				{
					title: '7. Taxes and currency',
					body: (
						<p>
							Applicable taxes may be calculated at checkout based on your location.
							Refunds, when issued, generally include the same tax amounts paid on the
							original transaction, where required by law.
						</p>
					),
				},
				{
					title: '8. Changes to this policy',
					body: (
						<p>
							We may update this Refund Policy from time to time. The current version
							will always be available on this page. Changes apply to future purchases
							and renewals after the updated effective date.
						</p>
					),
				},
				{
					title: '9. Contact',
					body: (
						<p>
							For billing or refund questions, contact{' '}
							<a href={`mailto:${LEGAL_SUPPORT_EMAIL}`}>{LEGAL_SUPPORT_EMAIL}</a>. For
							general terms of use, see our{' '}
							<a href="/terms">Terms of Service</a>.
						</p>
					),
				},
			]}
		/>
	);
}

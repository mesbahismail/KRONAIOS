import { LANDING_FAQS } from '@/lib/landingFaqs';
import {
	organizationJsonLd,
	softwareApplicationJsonLd,
} from '@/lib/seo';

function faqPageJsonLd() {
	return {
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: LANDING_FAQS.map((item) => ({
			'@type': 'Question',
			name: item.q,
			acceptedAnswer: {
				'@type': 'Answer',
				text: item.a,
			},
		})),
	};
}

/** Server-rendered JSON-LD for marketing pages. */
export default function MarketingJsonLd({ includeFaq = true }: { includeFaq?: boolean }) {
	const graphs = [
		organizationJsonLd,
		softwareApplicationJsonLd,
		...(includeFaq ? [faqPageJsonLd()] : []),
	];

	return (
		<script
			type="application/ld+json"
			dangerouslySetInnerHTML={{ __html: JSON.stringify(graphs) }}
		/>
	);
}

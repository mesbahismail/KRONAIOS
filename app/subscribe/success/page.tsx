import { redirect } from 'next/navigation';

/** Legacy Lemon Squeezy redirect URLs may still point here. */
export default function SubscribeSuccessPage() {
	redirect('/billing/success');
}

import { redirect } from 'next/navigation';
import { POST_CHECKOUT_QUERY } from '@/lib/subscription';

/** Legacy Lemon Squeezy redirect URLs may still point here. */
export default function SubscribeSuccessPage() {
	redirect(`/?${POST_CHECKOUT_QUERY}`);
}

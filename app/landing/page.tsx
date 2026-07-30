import { redirect } from 'next/navigation';

/** Legacy marketing URL — homepage is now `/` for logged-out visitors. */
export default function LandingPage() {
	redirect('/');
}

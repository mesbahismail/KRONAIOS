import { redirect } from 'next/navigation';

/** Profile is merged into Settings → Account. */
export default function ProfilePage() {
	redirect('/settings?tab=account');
}

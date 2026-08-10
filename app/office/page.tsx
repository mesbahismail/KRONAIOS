import { redirect } from 'next/navigation';

import Background from '@/components/Background';
import Top from '@/components/Top';
import { isKronaOfficeOwner } from '@/lib/kronaOffice';
import { createClient } from '@/utils/supabase/server';

export default async function KronaOfficePage() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) redirect('/signin');
	if (!isKronaOfficeOwner(user.email)) redirect('/');

	return (
		<div className="relative min-h-screen overflow-x-hidden">
			<Background />
			<div className="krona-main-content relative z-[1] min-w-0 !w-auto max-w-none overflow-x-hidden">
				<Top title="Krona Office" />
				<div className="w-full min-w-0 px-1 pb-10 pt-6 sm:pt-8">
					<h1 className="text-[28px] font-semibold leading-tight text-[var(--krona-text)] sm:text-[34px]">
						Krona Office
					</h1>
					<p className="mt-2 max-w-xl text-[15px] text-[var(--krona-text-muted)]">
						Owner control center. Analytics and data tools will land here.
					</p>
				</div>
			</div>
		</div>
	);
}

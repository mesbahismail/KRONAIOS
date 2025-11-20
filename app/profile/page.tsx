import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';

export default async function ProfilePage() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();
	if (!user) {
		redirect('/signin');
	}
	const { data: profile } = await supabase
		.from('profiles')
		.select('website')
		.eq('id', user.id)
		.single();
	return (
		<div>
			{user.email} {profile?.website}
		</div>
	);
}

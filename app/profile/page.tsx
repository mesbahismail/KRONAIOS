import { createClient } from '@/utils/supabase/server';
import { redirect } from 'next/navigation';
import Top from '@/components/Top';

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
			<Top title="Profile" />
			<div className="h-24" />
			{user.email} {profile?.website}
		</div>
	);
}

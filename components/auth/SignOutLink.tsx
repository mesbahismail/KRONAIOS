'use client';

import { createClient } from '@/utils/supabase/client';

type Props = {
	className?: string;
	redirectTo?: string;
	children?: React.ReactNode;
};

export default function SignOutLink({
	className,
	redirectTo = '/signin',
	children = 'Sign out',
}: Props) {
	const handleSignOut = async () => {
		const supabase = createClient();
		await supabase.auth.signOut();
		window.location.replace(redirectTo);
	};

	return (
		<button
			type="button"
			onClick={() => void handleSignOut()}
			className={`cursor-pointer border-0 bg-transparent p-0 font-inherit text-inherit ${className ?? ''}`}
		>
			{children}
		</button>
	);
}

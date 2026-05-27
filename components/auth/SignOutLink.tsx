import Link from 'next/link';

type Props = {
	className?: string;
	children?: React.ReactNode;
};

/** Server-side sign out — clears HTTP-only Supabase session cookies. */
export default function SignOutLink({ className, children = 'Sign out' }: Props) {
	return (
		<Link href="/auth/signout" className={className} prefetch={false}>
			{children}
		</Link>
	);
}

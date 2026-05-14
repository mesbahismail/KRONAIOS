import { getDefaultSignInView } from '@/utils/auth-helpers/settings';
import { cookies } from 'next/headers';
import SignInView from './sign-in-view';

export default async function SignIn() {
	const preferredSignInView =
		(await cookies()).get('preferredSignInView')?.value || null;
	const defaultView = getDefaultSignInView(preferredSignInView);

	return <SignInView params={Promise.resolve({ id: defaultView })} />;
}

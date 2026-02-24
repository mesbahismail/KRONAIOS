import { getDefaultSignInView } from '@/utils/auth-helpers/settings';
import { cookies } from 'next/headers';
import SignInWithView from './[id]/page';

export default async function SignIn() {
	const preferredSignInView =
		(await cookies()).get('preferredSignInView')?.value || null;
	const defaultView = getDefaultSignInView(preferredSignInView);

	return <SignInWithView params={Promise.resolve({ id: defaultView })} />;
}

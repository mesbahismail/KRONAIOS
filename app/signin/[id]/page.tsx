import SignInView from '../sign-in-view';

export default async function SignInPage(props: {
	params: Promise<{ id: string }>;
}) {
	return <SignInView params={props.params} />;
}

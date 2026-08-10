import SignInView from '../sign-in-view';

export default async function SignInPage(props: {
	params: Promise<{ id: string }>;
	searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
	return (
		<SignInView params={props.params} searchParams={props.searchParams} />
	);
}

import { redirect } from 'next/navigation';
import BillingSuccessActivator from '@/components/billing/BillingSuccessActivator';
import {
	fetchUserAccessContextForUser,
	userHasAppAccess,
} from '@/lib/access';
import { userIsAdmin } from '@/lib/admin';
import { DASHBOARD_UPGRADE_SUCCESS_URL } from '@/lib/subscription';
import { createClient } from '@/utils/supabase/server';

export default async function BillingSuccessPage() {
	const supabase = await createClient();
	const {
		data: { user },
	} = await supabase.auth.getUser();

	if (!user) {
		redirect('/signin?next=/billing/success');
	}

	const access = await fetchUserAccessContextForUser(supabase, user);
	if (
		userIsAdmin({ email: access.email, role: access.role }) ||
		userHasAppAccess(access)
	) {
		redirect(DASHBOARD_UPGRADE_SUCCESS_URL);
	}

	return <BillingSuccessActivator />;
}

import 'server-only';

export { sendTransactionalEmail, recordEmailEvent } from '@/lib/email/send';
export {
	enrollInNewUserOnboarding,
	enrollInFreeToProSequence,
	enrollInProOnboarding,
	resetSequenceEnrollment,
	processDueSequenceSteps,
	enrollEligibleFreeToProUsers,
	cancelFreeMarketingSequences,
} from '@/lib/email/sequences';
export {
	sendReleaseTestEmail,
	triggerReleaseCampaign,
} from '@/lib/email/release';
export { notifyUserConfirmed, notifyUserUpgradedToPro } from '@/lib/email/hooks';
export { sendNewUserWelcomeEmail } from '@/lib/email/welcome';
export { EMAIL_TEMPLATE_KEYS, EMAIL_SEQUENCE_KEYS } from '@/lib/email/types';

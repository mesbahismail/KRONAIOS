import 'server-only';

import * as React from 'react';
import { ConfirmRegistrationEmail } from '@/emails/auth/ConfirmRegistrationEmail';
import { ResetPasswordEmail } from '@/emails/auth/ResetPasswordEmail';
import { MagicLinkEmail } from '@/emails/auth/MagicLinkEmail';
import { EmailChangeEmail } from '@/emails/auth/EmailChangeEmail';
import { WelcomeEmail } from '@/emails/onboarding/WelcomeEmail';
import { FirstProjectEmail } from '@/emails/onboarding/FirstProjectEmail';
import { FirstFocusSessionEmail } from '@/emails/onboarding/FirstFocusSessionEmail';
import { RoutinesAndRemindersEmail } from '@/emails/onboarding/RoutinesAndRemindersEmail';
import { ProgressInsightsEmail } from '@/emails/onboarding/ProgressInsightsEmail';
import { UpgradeValueEmail } from '@/emails/conversion/UpgradeValueEmail';
import { ProFeaturesEmail } from '@/emails/conversion/ProFeaturesEmail';
import { TrialOrFreeReminderEmail } from '@/emails/conversion/TrialOrFreeReminderEmail';
import { UpgradeFinalEmail } from '@/emails/conversion/UpgradeFinalEmail';
import { WelcomeToProEmail } from '@/emails/pro-onboarding/WelcomeToProEmail';
import { ProProductivityFeaturesEmail } from '@/emails/pro-onboarding/ProProductivityFeaturesEmail';
import { ProInsightsEmail } from '@/emails/pro-onboarding/ProInsightsEmail';
import { ProAiAssistantEmail } from '@/emails/pro-onboarding/ProAiAssistantEmail';
import { ProSuccessEmail } from '@/emails/pro-onboarding/ProSuccessEmail';
import {
	ProductReleaseEmail,
	type ProductReleaseEmailProps,
} from '@/emails/releases/ProductReleaseEmail';
import { ReminderDueEmail } from '@/emails/product/ReminderDueEmail';
import { getAppBaseUrl } from '@/lib/email/config';
import {
	buildPreferencesUrl,
	buildUnsubscribeUrl,
} from '@/lib/email/unsubscribe';
import { DEFAULT_CHECKOUT_URL } from '@/lib/subscription';
import type { EmailTemplateKey } from '@/lib/email/types';

export type RenderEmailResult = {
	subject: string;
	react: React.ReactElement;
};

export type CommonEmailVars = {
	firstName?: string;
	userId?: string;
	ctaUrl?: string;
	actionUrl?: string;
	expiresIn?: string;
	release?: ProductReleaseEmailProps;
	reminder?: {
		name?: string;
		type?: string;
		dueLabel?: string;
	};
};

function marketingLinks(userId?: string) {
	if (!userId) {
		return {
			unsubscribeUrl: undefined as string | undefined,
			preferencesUrl: undefined as string | undefined,
		};
	}
	return {
		unsubscribeUrl: buildUnsubscribeUrl(userId) ?? undefined,
		preferencesUrl: buildPreferencesUrl(userId) ?? undefined,
	};
}

export function getTemplateSubject(emailKey: string, vars: CommonEmailVars = {}): string {
	switch (emailKey as EmailTemplateKey) {
		case 'auth.confirm_registration':
			return 'Confirm your Krona account';
		case 'auth.reset_password':
			return 'Reset your Krona password';
		case 'auth.magic_link':
			return 'Your Krona sign-in link';
		case 'auth.email_change':
			return 'Confirm your new Krona email';
		case 'onboarding.welcome':
			return 'Welcome to Krona';
		case 'onboarding.first_project':
			return 'Create your first project in Krona';
		case 'onboarding.first_focus':
			return 'Start a focus session in Krona';
		case 'onboarding.routines_reminders':
			return 'Build a routine that sticks';
		case 'onboarding.progress':
			return 'See your progress in Krona';
		case 'conversion.upgrade_value':
			return 'What Krona Pro adds';
		case 'conversion.pro_features':
			return 'Everything included in Krona Pro';
		case 'conversion.free_reminder':
			return 'Krona Pro is ready when you are';
		case 'conversion.upgrade_final':
			return 'One last note on Krona Pro';
		case 'pro.welcome':
			return 'Welcome to Krona Pro';
		case 'pro.productivity':
			return 'Where to start with Krona Pro';
		case 'pro.insights':
			return 'Read the story in your hours';
		case 'pro.ai':
			return 'Meet Krona AI';
		case 'pro.success':
			return 'A week that runs well in Krona';
		case 'release.product':
			return vars.release?.releaseTitle || 'What’s new in Krona';
		case 'reminders.due':
			return vars.reminder?.name
				? `Reminder: ${vars.reminder.name}`
				: 'Your Krona reminder is due';
		default:
			return 'Krona';
	}
}

export function renderEmailTemplate(
	emailKey: string,
	vars: CommonEmailVars = {},
): RenderEmailResult {
	const base = getAppBaseUrl();
	const firstName = vars.firstName || 'there';
	const links = marketingLinks(vars.userId);
	const workspaceUrl = `${base}/`;
	const subject = getTemplateSubject(emailKey, vars);

	switch (emailKey as EmailTemplateKey) {
		case 'auth.confirm_registration':
			return {
				subject,
				react: React.createElement(ConfirmRegistrationEmail, {
					firstName,
					actionUrl: vars.actionUrl || `${base}/auth/callback`,
					expiresIn: vars.expiresIn,
				}),
			};
		case 'auth.reset_password':
			return {
				subject,
				react: React.createElement(ResetPasswordEmail, {
					firstName,
					actionUrl: vars.actionUrl || `${base}/auth/reset_password`,
					expiresIn: vars.expiresIn,
				}),
			};
		case 'auth.magic_link':
			return {
				subject,
				react: React.createElement(MagicLinkEmail, {
					firstName,
					actionUrl: vars.actionUrl || `${base}/auth/callback`,
					expiresIn: vars.expiresIn,
				}),
			};
		case 'auth.email_change':
			return {
				subject,
				react: React.createElement(EmailChangeEmail, {
					firstName,
					actionUrl: vars.actionUrl || `${base}/auth/callback`,
					expiresIn: vars.expiresIn,
				}),
			};
		case 'onboarding.welcome':
			return {
				subject,
				react: React.createElement(WelcomeEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || workspaceUrl,
					...links,
				}),
			};
		case 'onboarding.first_project':
			return {
				subject,
				react: React.createElement(FirstProjectEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || `${base}/projects`,
					...links,
				}),
			};
		case 'onboarding.first_focus':
			return {
				subject,
				react: React.createElement(FirstFocusSessionEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || workspaceUrl,
					...links,
				}),
			};
		case 'onboarding.routines_reminders':
			return {
				subject,
				react: React.createElement(RoutinesAndRemindersEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || `${base}/routine`,
					...links,
				}),
			};
		case 'onboarding.progress':
			return {
				subject,
				react: React.createElement(ProgressInsightsEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || `${base}/performance`,
					...links,
				}),
			};
		case 'conversion.upgrade_value':
			return {
				subject,
				react: React.createElement(UpgradeValueEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || `${base}/subscribe`,
					...links,
				}),
			};
		case 'conversion.pro_features':
			return {
				subject,
				react: React.createElement(ProFeaturesEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || `${base}/subscribe`,
					...links,
				}),
			};
		case 'conversion.free_reminder':
			return {
				subject,
				react: React.createElement(TrialOrFreeReminderEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || DEFAULT_CHECKOUT_URL,
					...links,
				}),
			};
		case 'conversion.upgrade_final':
			return {
				subject,
				react: React.createElement(UpgradeFinalEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || `${base}/subscribe`,
					...links,
				}),
			};
		case 'pro.welcome':
			return {
				subject,
				react: React.createElement(WelcomeToProEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || workspaceUrl,
					...links,
				}),
			};
		case 'pro.productivity':
			return {
				subject,
				react: React.createElement(ProProductivityFeaturesEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || `${base}/notes`,
					...links,
				}),
			};
		case 'pro.insights':
			return {
				subject,
				react: React.createElement(ProInsightsEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || `${base}/performance`,
					...links,
				}),
			};
		case 'pro.ai':
			return {
				subject,
				react: React.createElement(ProAiAssistantEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || workspaceUrl,
					...links,
				}),
			};
		case 'pro.success':
			return {
				subject,
				react: React.createElement(ProSuccessEmail, {
					firstName,
					workspaceUrl,
					ctaUrl: vars.ctaUrl || workspaceUrl,
					...links,
				}),
			};
		case 'release.product':
			return {
				subject,
				react: React.createElement(ProductReleaseEmail, {
					firstName,
					...vars.release,
					unsubscribeUrl: links.unsubscribeUrl,
					preferencesUrl: links.preferencesUrl,
				}),
			};
		case 'reminders.due':
			return {
				subject,
				react: React.createElement(ReminderDueEmail, {
					firstName,
					reminderName: vars.reminder?.name || 'Your reminder',
					reminderType: vars.reminder?.type || 'Personal',
					dueLabel: vars.reminder?.dueLabel || 'now',
					ctaUrl: vars.ctaUrl || `${base}/reminders`,
				}),
			};
		default:
			throw new Error(`Unknown email template key: ${emailKey}`);
	}
}

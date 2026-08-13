import { parseBirthDateInput } from '@/lib/profileBirthday';

/** Extra Google scopes so complete-profile can prefill birthday + job. */
export const GOOGLE_PEOPLE_SCOPES = [
	'openid',
	'email',
	'profile',
	'https://www.googleapis.com/auth/user.birthday.read',
	'https://www.googleapis.com/auth/user.organization.read',
].join(' ');

export type GooglePeoplePrefill = {
	firstName: string;
	lastName: string;
	email: string;
	birthDate: string;
	job: string;
};

type PeopleDate = { year?: number; month?: number; day?: number };

type PeopleName = {
	givenName?: string;
	familyName?: string;
	displayName?: string;
	metadata?: { primary?: boolean };
};

type PeopleEmail = {
	value?: string;
	metadata?: { primary?: boolean };
};

type PeopleBirthday = {
	date?: PeopleDate;
	metadata?: { primary?: boolean };
};

type PeopleOrg = {
	title?: string;
	name?: string;
	current?: boolean;
};

type PeopleOccupation = { value?: string };

type PeoplePerson = {
	names?: PeopleName[];
	emailAddresses?: PeopleEmail[];
	birthdays?: PeopleBirthday[];
	organizations?: PeopleOrg[];
	occupations?: PeopleOccupation[];
};

function pickPrimary<T extends { metadata?: { primary?: boolean } }>(
	rows: T[] | undefined,
): T | undefined {
	if (!rows?.length) return undefined;
	return rows.find((row) => row.metadata?.primary) ?? rows[0];
}

function birthdayToIso(date?: PeopleDate): string {
	if (!date?.year || !date.month || !date.day) return '';
	if (date.year < 1900) return '';
	const iso = `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
	return parseBirthDateInput(iso) ?? '';
}

function jobFromPerson(person: PeoplePerson): string {
	const orgs = person.organizations ?? [];
	const current = orgs.find((org) => org.current && org.title?.trim());
	if (current?.title?.trim()) return current.title.trim();
	const anyTitle = orgs.find((org) => org.title?.trim());
	if (anyTitle?.title?.trim()) return anyTitle.title.trim();
	const occupation = person.occupations?.find((row) => row.value?.trim());
	return occupation?.value?.trim() ?? '';
}

export function splitDisplayName(full: string): { first: string; last: string } {
	const parts = full.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return { first: '', last: '' };
	if (parts.length === 1) return { first: parts[0], last: '' };
	return { first: parts[0], last: parts.slice(1).join(' ') };
}

/** Fetch name / email / birthday / job from Google People API. Best-effort. */
export async function fetchGooglePeoplePrefill(
	accessToken: string | null | undefined,
): Promise<GooglePeoplePrefill | null> {
	const token = accessToken?.trim();
	if (!token) return null;

	try {
		const url = new URL('https://people.googleapis.com/v1/people/me');
		url.searchParams.set(
			'personFields',
			'names,emailAddresses,birthdays,organizations,occupations',
		);
		const res = await fetch(url, {
			headers: { Authorization: `Bearer ${token}` },
			cache: 'no-store',
		});
		if (!res.ok) {
			console.warn('[google-people] fetch failed:', res.status);
			return null;
		}
		const person = (await res.json()) as PeoplePerson;
		const name = pickPrimary(person.names);
		const email = pickPrimary(person.emailAddresses)?.value?.trim() ?? '';
		const birthday =
			pickPrimary(person.birthdays)?.date ??
			person.birthdays?.find((row) => row.date?.year && row.date.month && row.date.day)
				?.date;
		const fromDisplay = splitDisplayName(name?.displayName ?? '');

		return {
			firstName: name?.givenName?.trim() || fromDisplay.first,
			lastName: name?.familyName?.trim() || fromDisplay.last,
			email,
			birthDate: birthdayToIso(birthday),
			job: jobFromPerson(person),
		};
	} catch (err) {
		console.warn('[google-people] fetch failed:', err);
		return null;
	}
}

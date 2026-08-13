export type OfficeRankItem = {
	label: string;
	count: number;
	percent: number;
};

export type OfficeLeadRow = {
	email: string;
	source: string;
	medium: string | null;
	campaign: string | null;
	capturedAt: string;
};

export type OfficeLeadTracker = {
	/** Any stored first-touch record, including Direct. */
	tracked: number;
	/** Non-Direct first-touch (UTM, click id, or referrer). */
	attributed: number;
	unattributed: number;
	paid: number;
	organic: number;
	referral: number;
	direct: number;
	other: number;
	last7Days: number;
	last30Days: number;
	paidLast7Days: number;
	paidLast30Days: number;
	topCampaigns: OfficeRankItem[];
	recent: OfficeLeadRow[];
};

export type OfficeMetrics = {
	generatedAt: string;
	totalUsers: number;
	activeUsers: number;
	activeWindowDays: number;
	proUsers: number;
	proConversionPercent: number;
	topCountries: OfficeRankItem[];
	topJobs: OfficeRankItem[];
	topAges: OfficeRankItem[];
	topAcquisitionSources: OfficeRankItem[];
	leads: OfficeLeadTracker;
	profileCoverage: {
		withCountry: number;
		withJob: number;
		withBirthday: number;
		withAcquisition: number;
	};
};

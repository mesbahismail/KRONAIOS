export type OfficeRankItem = {
	label: string;
	count: number;
	percent: number;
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
	profileCoverage: {
		withCountry: number;
		withJob: number;
		withBirthday: number;
		withAcquisition: number;
	};
};

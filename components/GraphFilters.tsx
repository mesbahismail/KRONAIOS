'use client';

import * as React from 'react';

type GraphFiltersProps = {
	timeFilter: string;
	setTimeFilter: React.Dispatch<React.SetStateAction<string>>;
};

function GraphFilters({ timeFilter, setTimeFilter }: GraphFiltersProps) {
	return (
		<div className="flex gap-4 items-center w-full">
			<select
				value={timeFilter}
				onChange={(e) => setTimeFilter(e.target.value)}
				style={{
					padding: '8px 16px',
					borderRadius: '12px',
					border: '1px solid #ccc',
					fontSize: '16px',
				}}
			>
				<option value="7d">Last 7 days</option>
				<option value="30d">Last 30 days</option>
				<option value="90d">Last 90 days</option>
				<option value="365d">Last year</option>
			</select>
		</div>
	);
}

export default GraphFilters;

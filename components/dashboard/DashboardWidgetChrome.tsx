'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, IconButton, Typography } from '@mui/joy';
import { ArrowRight, GripVertical } from 'lucide-react';
import { kronaSecondaryIconButtonSx, kronaWidgetCardSx } from '@/lib/kronaStyles';
import {
	DASHBOARD_DRAG_MIME,
	parseDragWidgetId,
	type DashboardWidgetId,
} from '@/lib/dashboardLayout';
import {
	useDashboardLayout,
	useDashboardWidgetPlacement,
} from '@/components/dashboard/DashboardLayoutContext';

export function DashboardWidgetDragHandle({ id }: { id: DashboardWidgetId }) {
	const { setDraggingId } = useDashboardLayout();

	return (
		<IconButton
			className="krona-widget-drag-handle"
			size="sm"
			variant="plain"
			aria-label="Move widget"
			draggable
			onDragStart={(e) => {
				e.dataTransfer.effectAllowed = 'move';
				e.dataTransfer.setData(DASHBOARD_DRAG_MIME, id);
				e.dataTransfer.setData('text/plain', id);
				setDraggingId(id);
			}}
			onDragEnd={() => setDraggingId(null)}
			sx={{
				...kronaSecondaryIconButtonSx,
				opacity: 0,
				cursor: 'grab',
				transition: 'opacity 0.15s ease',
				'&:active': { cursor: 'grabbing' },
			}}
		>
			<GripVertical size={16} aria-hidden />
		</IconButton>
	);
}

export function DashboardWidgetShell({
	id,
	children,
	sx,
}: {
	id: DashboardWidgetId;
	children: React.ReactNode;
	sx?: Record<string, unknown>;
}) {
	const placement = useDashboardWidgetPlacement(id);
	const { swapWidgets, draggingId, setDraggingId } = useDashboardLayout();
	const [dropActive, setDropActive] = React.useState(false);

	const isDragging = draggingId === id;
	const canDrop = draggingId != null && draggingId !== id;

	return (
		<Box
			className="krona-dashboard-widget"
			onDragOver={(e) => {
				if (!canDrop) return;
				e.preventDefault();
				e.dataTransfer.dropEffect = 'move';
				setDropActive(true);
			}}
			onDragLeave={() => setDropActive(false)}
			onDrop={(e) => {
				e.preventDefault();
				setDropActive(false);
				const source =
					parseDragWidgetId(e.dataTransfer.getData(DASHBOARD_DRAG_MIME)) ||
					parseDragWidgetId(e.dataTransfer.getData('text/plain'));
				if (source && source !== id) swapWidgets(source, id);
				setDraggingId(null);
			}}
			sx={{
				...kronaWidgetCardSx,
				gridColumn: placement.gridColumn,
				gridRow: placement.gridRow,
				order: placement.order,
				position: 'relative',
				opacity: isDragging ? 0.45 : 1,
				transition: 'opacity 0.15s ease, box-shadow 0.15s ease',
				boxShadow: dropActive
					? '0 0 0 2px color-mix(in srgb, #534fff 55%, transparent)'
					: 'none',
				'&:hover .krona-widget-drag-handle': {
					opacity: 1,
				},
				...sx,
			}}
		>
			{children}
		</Box>
	);
}

function DashboardWidgetTitle({
	href,
	children,
}: {
	href?: string;
	children: React.ReactNode;
}) {
	const inner = (
		<Typography
			level="title-lg"
			component={href ? 'span' : 'div'}
			sx={{
				color: 'var(--krona-text)',
				fontWeight: 700,
				fontFamily: 'Poppins, sans-serif',
				...(href
					? {
							cursor: 'pointer',
							width: 'fit-content',
							borderRadius: '10px',
							px: 0.5,
							mx: -0.5,
							transition: 'color 0.2s, background 0.2s',
							'&:hover': {
								background: 'var(--krona-secondary-bg)',
							},
						}
					: {}),
			}}
		>
			{children}
		</Typography>
	);

	if (!href) return inner;

	return (
		<NextLink href={href} style={{ textDecoration: 'none' }}>
			<Box
				sx={{
					display: 'inline-flex',
					alignItems: 'center',
					gap: 0.5,
					'& .krona-widget-title-arrow': {
						opacity: 0,
						transition: 'opacity 0.2s',
					},
					'&:hover .krona-widget-title-arrow': { opacity: 1 },
				}}
			>
				{inner}
				<ArrowRight
					className="krona-widget-title-arrow"
					size={16}
					color="var(--krona-text-muted)"
					aria-hidden
				/>
			</Box>
		</NextLink>
	);
}

export function DashboardWidgetHeader({
	widgetId,
	title,
	href,
	actions,
	mb = 1.5,
}: {
	widgetId: DashboardWidgetId;
	title: React.ReactNode;
	href?: string;
	actions?: React.ReactNode;
	mb?: number;
}) {
	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				mb,
				gap: 1,
				flexShrink: 0,
			}}
		>
			<DashboardWidgetTitle href={href}>{title}</DashboardWidgetTitle>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
				<DashboardWidgetDragHandle id={widgetId} />
				{actions}
			</Box>
		</Box>
	);
}

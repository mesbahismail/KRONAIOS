'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { Box, IconButton, Typography } from '@mui/joy';
import type { SxProps } from '@mui/joy/styles/types';
import { ArrowRight, GripVertical } from 'lucide-react';
import {
	kronaMenuSx,
	kronaSecondaryIconButtonSx,
	kronaWidgetCardSx,
	kronaWidgetPaddingSx,
} from '@/lib/kronaStyles';
import {
	canSwapWidgets,
	parseDragWidgetId,
	type DashboardWidgetId,
} from '@/lib/dashboardLayout';
import {
	DASHBOARD_DRAG_MIME,
	useDashboardLayout,
	useDashboardWidgetPlacement,
} from '@/components/dashboard/DashboardLayoutContext';

const EMPTY_DRAG_IMAGE =
	typeof document !== 'undefined'
		? (() => {
				const el = document.createElement('div');
				el.style.width = '1px';
				el.style.height = '1px';
				el.style.opacity = '0';
				el.style.position = 'fixed';
				el.style.top = '-1000px';
				return el;
			})()
		: null;

export function DashboardWidgetDragHandle({ id }: { id: DashboardWidgetId }) {
	const { beginDrag, endDrag } = useDashboardLayout();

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
				beginDrag(id);

				if (EMPTY_DRAG_IMAGE) {
					document.body.appendChild(EMPTY_DRAG_IMAGE);
					e.dataTransfer.setDragImage(EMPTY_DRAG_IMAGE, 0, 0);
					requestAnimationFrame(() => EMPTY_DRAG_IMAGE.remove());
				}
			}}
			onDragEnd={() => {
				endDrag();
			}}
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
	sx?: SxProps;
}) {
	const placement = useDashboardWidgetPlacement(id);
	const { draggingId, commitDrag, setHoverTargetId, hoverTargetId } =
		useDashboardLayout();
	const [dropActive, setDropActive] = React.useState(false);
	const dragEnterCountRef = React.useRef(0);

	const isDragging = draggingId === id;
	const isValidDropTarget =
		draggingId != null && draggingId !== id && canSwapWidgets(draggingId, id);
	const isPreviewTarget = isValidDropTarget && dropActive && hoverTargetId === id;

	const clearDropHighlight = React.useCallback(() => {
		dragEnterCountRef.current = 0;
		setDropActive(false);
		if (hoverTargetId === id) setHoverTargetId(null);
	}, [hoverTargetId, id, setHoverTargetId]);

	React.useEffect(() => {
		if (!draggingId) clearDropHighlight();
	}, [draggingId, clearDropHighlight]);

	return (
		<Box
			className="krona-dashboard-widget"
			data-tour={`widget-${id}`}
			data-widget-id={id}
			onDragEnter={(e: React.DragEvent) => {
				if (!draggingId || draggingId === id || !canSwapWidgets(draggingId, id)) return;
				e.preventDefault();
				dragEnterCountRef.current += 1;
				if (dragEnterCountRef.current === 1) {
					setDropActive(true);
					setHoverTargetId(id);
				}
			}}
			onDragOver={(e: React.DragEvent) => {
				if (!draggingId || draggingId === id) return;
				if (!canSwapWidgets(draggingId, id)) return;
				e.preventDefault();
				e.stopPropagation();
				e.dataTransfer.dropEffect = 'move';
				if (hoverTargetId !== id) setHoverTargetId(id);
			}}
			onDragLeave={(e: React.DragEvent) => {
				const related = e.relatedTarget as Node | null;
				if (related && e.currentTarget.contains(related)) return;
				dragEnterCountRef.current = Math.max(0, dragEnterCountRef.current - 1);
				if (dragEnterCountRef.current === 0) clearDropHighlight();
			}}
			onDrop={(e: React.DragEvent) => {
				e.preventDefault();
				e.stopPropagation();
				clearDropHighlight();
				const source =
					parseDragWidgetId(e.dataTransfer.getData(DASHBOARD_DRAG_MIME)) ||
					parseDragWidgetId(e.dataTransfer.getData('text/plain'));
				if (source && source !== id) {
					commitDrag(id);
				}
			}}
			sx={[
				kronaWidgetCardSx,
				kronaWidgetPaddingSx,
				{
					gridColumn: placement.gridColumn,
					gridRow: placement.gridRow,
					order: placement.order,
					position: 'relative',
					transition: draggingId
						? 'opacity 0.15s ease, outline 0.15s ease'
						: 'grid-column 0.22s ease, grid-row 0.22s ease, opacity 0.15s ease, outline 0.15s ease',
					opacity: isDragging ? 0.45 : 1,
					outline: isPreviewTarget
						? '2px solid color-mix(in srgb, #534fff 70%, transparent)'
						: isDragging
							? '2px dashed color-mix(in srgb, var(--krona-text) 28%, transparent)'
							: 'none',
					outlineOffset: -2,
					'&:hover .krona-widget-drag-handle': {
						opacity: 1,
					},
				},
				...(sx ? [sx] : []),
			] as SxProps}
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
				lineHeight: 1.2,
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

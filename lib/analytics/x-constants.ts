/** X (Twitter) Pixel IDs — safe to import from server layouts. */

export const X_PIXEL_ID =
	process.env.NEXT_PUBLIC_X_PIXEL_ID?.trim() || 'qaf02';

/** Lead event in Events Manager. Update if the tracker is recreated. */
export const X_LEAD_EVENT_ID =
	process.env.NEXT_PUBLIC_X_LEAD_EVENT_ID?.trim() || 'tw-qaf02-qaf07';

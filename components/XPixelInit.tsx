'use client';

import { useServerInsertedHTML } from 'next/navigation';
import { X_PIXEL_ID } from '@/lib/analytics/x-constants';

const X_PIXEL_INIT_SCRIPT = `!function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);},s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',u.onload=function(){e.__kronaUwtReady=true;},a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');twq('config','${X_PIXEL_ID}');`;

/**
 * Injects the X uwt bootstrap into the SSR HTML stream (not the React tree),
 * so React 19 does not warn about client-rendered `<script>` tags.
 */
export default function XPixelInit() {
	useServerInsertedHTML(() => (
		<script
			id="x-pixel"
			dangerouslySetInnerHTML={{ __html: X_PIXEL_INIT_SCRIPT }}
		/>
	));
	return null;
}

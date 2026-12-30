import { defineMiddleware } from "astro:middleware";
import { ADMIN_PAGE_SECTIONS_CSS, ADMIN_PAGE_SECTIONS_JS } from "./lib/admin-page-sections";

const INJECTION = `<style id="emdash-page-sections-css">${ADMIN_PAGE_SECTIONS_CSS}</style><script id="emdash-page-sections-js">${ADMIN_PAGE_SECTIONS_JS}</script>`;

export const onRequest = defineMiddleware(async (context, next) => {
	const response = await next();

	const pathname = context.url.pathname;
	if (pathname !== "/_emdash/admin" && !pathname.startsWith("/_emdash/admin/")) {
		return response;
	}

	const contentType = response.headers.get("content-type") ?? "";
	if (response.status !== 200 || !contentType.includes("text/html")) {
		return response;
	}

	const html = await response.text();
	const headCloseIdx = html.indexOf("</head>");
	if (headCloseIdx === -1) {
		return new Response(html, {
			status: response.status,
			statusText: response.statusText,
			headers: response.headers,
		});
	}

	const injected = `${html.slice(0, headCloseIdx)}${INJECTION}${html.slice(headCloseIdx)}`;
	const headers = new Headers(response.headers);
	headers.delete("content-length");

	return new Response(injected, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
});

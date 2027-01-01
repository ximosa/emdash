export type VideoProvider = "youtube" | "vimeo" | "file";

export interface ResolvedVideo {
	provider: VideoProvider;
	/** Provider id for YouTube/Vimeo. Omitted for direct files. */
	id?: string;
	/** URL ready to be used as iframe/video src when the modal opens. */
	src: string;
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const VIMEO_ID_RE = /^\d+$/;
const VIDEO_FILE_RE = /\.(mp4|m4v|webm|ogv|ogg|mov)(?:[?#].*)?$/i;
const YOUTUBE_HOSTS = new Set([
	"youtube.com",
	"m.youtube.com",
	"music.youtube.com",
	"youtube-nocookie.com",
]);
const VIMEO_HOSTS = new Set(["vimeo.com", "player.vimeo.com"]);
const HTML_MEDIA_SRC_RE =
	/<(?:iframe|video|source)\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;

function youtubeVideo(id: string): ResolvedVideo {
	return {
		provider: "youtube",
		id,
		src: `https://www.youtube.com/embed/${id}?autoplay=1`,
	};
}

function vimeoVideo(id: string): ResolvedVideo {
	return {
		provider: "vimeo",
		id,
		src: `https://player.vimeo.com/video/${id}?autoplay=1`,
	};
}

function fileVideo(src: string): ResolvedVideo {
	return { provider: "file", src };
}

function decodeHtmlEntities(value: string): string {
	return value
		.replaceAll("&amp;", "&")
		.replaceAll("&quot;", '"')
		.replaceAll("&#39;", "'")
		.replaceAll("&lt;", "<")
		.replaceAll("&gt;", ">");
}

/**
 * Normalizes a YouTube/Vimeo URL or ID, or a direct video file URL.
 * Returns null when the value is not a supported video.
 */
export function resolveVideoSource(
	input: string | null | undefined,
	options: { forceFile?: boolean } = {},
): ResolvedVideo | null {
	if (typeof input !== "string") return null;

	let raw = input.trim();
	if (!raw) return null;
	raw = decodeHtmlEntities(raw);

	// Bare provider IDs (e.g. "dQw4w9WgXcQ" or "76979871").
	if (!raw.includes("/") && !raw.includes("?") && !raw.includes("#")) {
		if (VIMEO_ID_RE.test(raw)) return vimeoVideo(raw);
		if (YOUTUBE_ID_RE.test(raw)) return youtubeVideo(raw);
	}

	// Relative direct video file.
	if (
		(raw.startsWith("/") || raw.startsWith("./") || raw.startsWith("../")) &&
		VIDEO_FILE_RE.test(raw)
	) {
		return fileVideo(raw);
	}

	let url: URL;
	try {
		const candidate = raw.startsWith("//")
			? `https:${raw}`
			: /^[a-z][a-z0-9+.-]*:/i.test(raw)
				? raw
				: `https://${raw}`;
		url = new URL(candidate);
	} catch {
		return null;
	}

	if (url.protocol !== "http:" && url.protocol !== "https:") return null;

	const host = url.hostname.toLowerCase().replace(/^www\./, "");

	if (host === "youtu.be") {
		const id = url.pathname.split("/").filter(Boolean)[0];
		if (id && YOUTUBE_ID_RE.test(id)) return youtubeVideo(id);
		return null;
	}

	if (YOUTUBE_HOSTS.has(host)) {
		let id: string | null = null;
		if (url.pathname === "/watch") {
			id = url.searchParams.get("v");
		} else {
			id = url.pathname.match(
				/^\/(?:embed|shorts|live|v)\/([A-Za-z0-9_-]{11})(?:\/|$)/,
			)?.[1] ?? null;
		}
		if (id && YOUTUBE_ID_RE.test(id)) return youtubeVideo(id);
		return null;
	}

	if (VIMEO_HOSTS.has(host)) {
		const id = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/|$)/)?.[1];
		if (id && VIMEO_ID_RE.test(id)) return vimeoVideo(id);
		return null;
	}

	if (options.forceFile || VIDEO_FILE_RE.test(url.pathname)) {
		return fileVideo(url.href);
	}

	return null;
}

function findVideoInHtml(html: string): ResolvedVideo | null {
	HTML_MEDIA_SRC_RE.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = HTML_MEDIA_SRC_RE.exec(html)) !== null) {
		const resolved = resolveVideoSource(match[1]);
		if (resolved) return resolved;
	}
	return null;
}

/**
 * Extracts a supported video from a PortableText embed/iframe/video/html block.
 * Returns null for non-video blocks (maps, audio, regular links, etc.).
 */
export function getVideoFromBlock(node: unknown): ResolvedVideo | null {
	if (!node || typeof node !== "object") return null;
	const block = node as Record<string, unknown>;
	const type = block._type;

	if (type === "embed") {
		if (block.provider === "audio") return null;
		const url = typeof block.url === "string" ? block.url : null;
		if (url) {
			const resolved = resolveVideoSource(url, {
				forceFile: block.provider === "video",
			});
			if (resolved) return resolved;
		}
		if (typeof block.html === "string") return findVideoInHtml(block.html);
		return null;
	}

	if (type === "iframe") {
		return typeof block.src === "string" ? resolveVideoSource(block.src) : null;
	}

	if (type === "video") {
		const asset = block.asset;
		if (!asset || typeof asset !== "object") return null;
		const media = asset as Record<string, unknown>;
		const url = typeof media.url === "string" ? media.url : null;
		if (url) {
			const resolved = resolveVideoSource(url, { forceFile: true });
			if (resolved) return resolved;
		}
		const ref = typeof media._ref === "string" ? media._ref : null;
		if (!ref) return null;
		const provider =
			typeof media.provider === "string" ? media.provider.toLowerCase() : "";
		if (provider.includes("youtube") || provider.includes("vimeo")) {
			return resolveVideoSource(ref);
		}
		return resolveVideoSource(ref);
	}

	if (type === "htmlBlock" && typeof block.html === "string") {
		return findVideoInHtml(block.html);
	}

	return null;
}

function findVideoInValue(value: unknown): ResolvedVideo | null {
	if (Array.isArray(value)) {
		for (const item of value) {
			const found = findVideoInValue(item);
			if (found) return found;
		}
		return null;
	}

	if (!value || typeof value !== "object") return null;

	const block = value as Record<string, unknown>;
	const direct = getVideoFromBlock(block);
	if (direct) return direct;

	for (const [key, child] of Object.entries(block)) {
		if (key === "_type") continue;
		if (child && typeof child === "object") {
			const found = findVideoInValue(child);
			if (found) return found;
		}
	}

	return null;
}

/**
 * Resolves the article video summary from an explicit field (`video_url`,
 * `videoUrl`) or, as a fallback, from the first video block in PortableText.
 */
export function findArticleVideo(data: unknown): ResolvedVideo | null {
	if (!data || typeof data !== "object") return null;
	const record = data as Record<string, unknown>;

	for (const key of ["video_url", "videoUrl"]) {
		const value = record[key];
		if (typeof value === "string") {
			const resolved = resolveVideoSource(value, { forceFile: true });
			if (resolved) return resolved;
		}
	}

	return findVideoInValue(record.content);
}

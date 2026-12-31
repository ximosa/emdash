import react from "@astrojs/react";
import { defineConfig, fontProviders } from "astro/config";
import emdash from "emdash/astro";

const useLocalNode = process.env.EMDASH_LOCAL_NODE === "1";

const adapter = useLocalNode
	? (await import("@astrojs/node")).default({ mode: "standalone" })
	: (await import("@astrojs/cloudflare")).default();

const emdashConfig = useLocalNode
	? {
			database: (await import("emdash/db")).sqlite({ url: "file:./data.db" }),
			storage: (await import("emdash/astro")).local({
				directory: "./uploads",
				baseUrl: "/_emdash/api/media/file",
			}),
		}
	: {
			database: (await import("@emdash-cms/cloudflare")).d1({
				binding: "DB",
				session: "auto",
				coalesce: true,
			}),
			storage: (await import("@emdash-cms/cloudflare")).r2({
				binding: "MEDIA",
			}),
		};

export default defineConfig({
	output: "server",
	adapter,
	server: {
		host: "0.0.0.0",
		port: 3000,
	},
	image: {
		layout: "constrained",
		responsiveStyles: true,
	},
	integrations: [react(), emdash(emdashConfig)],
	fonts: [
		{
			provider: fontProviders.google(),
			name: "Inter",
			cssVariable: "--font-sans",
			weights: [400, 500, 600, 700],
			fallbacks: ["sans-serif"],
		},
		{
			provider: fontProviders.google(),
			name: "JetBrains Mono",
			cssVariable: "--font-mono",
			weights: [400, 500],
			fallbacks: ["monospace"],
		},
	],
	devToolbar: { enabled: false },
});

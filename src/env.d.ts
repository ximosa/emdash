/// <reference types="astro/client" />

declare global {
	namespace Cloudflare {
		interface Env {
			/** Resend API key. Provision with: wrangler secret put RESEND_API_KEY */
			RESEND_API_KEY: string;
			/** Optional verified sender override, e.g. "Web <noreply@webgae.com>". */
			CONTACT_FROM?: string;
			/** Optional destination inbox override for contact form submissions. */
			CONTACT_TO?: string;
		}
	}
}

export {};

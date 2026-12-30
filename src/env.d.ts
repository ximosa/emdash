/// <reference types="astro/client" />

declare global {
	namespace NodeJS {
		interface ProcessEnv {
			/** Resend API key */
			RESEND_API_KEY?: string;
			/** Optional verified sender override, e.g. "Web <noreply@webgae.com>". */
			CONTACT_FROM?: string;
			/** Optional destination inbox override for contact form submissions. */
			CONTACT_TO?: string;
		}
	}
}

export {};

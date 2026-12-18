import type { PluginDescriptor } from "emdash";

const pluginId = "webgae-contact-form";

export function contactFormPlugin(entrypoint: string): PluginDescriptor {
	return {
		id: pluginId,
		version: "1.0.0",
		format: "native",
		entrypoint,
		adminEntry: entrypoint.replace(/runtime\.ts$/, "admin.tsx"),
		adminPages: [{ path: "/settings", label: "Formulario de contacto", icon: "mail" }],
		capabilities: ["email:send", "hooks.email-transport:register", "network:request"],
		allowedHosts: ["api.resend.com"],
	};
}

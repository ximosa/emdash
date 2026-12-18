import { z } from "astro/zod";
import { env } from "cloudflare:workers";
import { definePlugin } from "emdash";

const pluginId = "webgae-contact-form";
const adminPages = [{ path: "/settings", label: "Formulario de contacto", icon: "mail" }];
const runtimeEnv = env as unknown as Record<string, string | undefined>;

const contactInput = z.object({
	name: z.string().trim().min(2).max(100),
	email: z.string().trim().email().max(254),
	company: z.string().trim().max(120).default(""),
	projectType: z
		.enum(["Web corporativa", "Landing de conversion", "Ecommerce", "Plataforma a medida"])
		.default("Web corporativa"),
	message: z.string().trim().min(10).max(5000),
	website: z.string().max(0).optional(),
});

const settingsInput = z.object({ recipientAddress: z.string().trim().email().max(254) });

export function createPlugin() {
	return definePlugin({
		id: pluginId,
		version: "1.0.0",
		capabilities: ["email:send", "hooks.email-transport:register", "network:request"],
		allowedHosts: ["api.resend.com"],
		admin: { pages: adminPages },
		hooks: {
			"email:deliver": {
				exclusive: true,
				handler: async ({ message }, ctx) => {
					const apiKey = runtimeEnv.RESEND_API_KEY;
					const from = runtimeEnv.CONTACT_FROM;
					if (!apiKey || !from) {
						throw new Error("Configura RESEND_API_KEY y CONTACT_FROM para enviar correos reales.");
					}
					if (!ctx.http) throw new Error("El acceso de red del plugin no está disponible.");

					const response = await ctx.http.fetch("https://api.resend.com/emails", {
						method: "POST",
						headers: {
							Authorization: `Bearer ${apiKey}`,
							"Content-Type": "application/json",
						},
						body: JSON.stringify({
							from,
							to: message.to,
							subject: message.subject,
							text: message.text,
							...(message.html ? { html: message.html } : {}),
						}),
					});

					if (!response.ok) {
						ctx.log.error("Resend rechazó el correo de contacto", { status: response.status });
						throw new Error("El proveedor de correo no pudo enviar el mensaje.");
					}
				},
			},
		},
		routes: {
			status: {
				handler: async (ctx) => ({
					recipientAddress:
						(await ctx.kv.get<string>("settings:recipientAddress")) || "info@webgae.com",
					resendConfigured: Boolean(runtimeEnv.RESEND_API_KEY && runtimeEnv.CONTACT_FROM),
				}),
			},
			"settings/save": {
				input: settingsInput,
				handler: async (ctx) => {
					const { recipientAddress } = settingsInput.parse(ctx.input);
					await ctx.kv.set("settings:recipientAddress", recipientAddress);
					return { success: true };
				},
			},
			send: {
				public: true,
				input: contactInput,
				handler: async (ctx) => {
					const { name, email, company, projectType, message, website } = contactInput.parse(
						ctx.input,
					);
					// Honeypot for basic bot filtering. Return a success-shaped response to bots.
					if (website) return { success: true };
					if (!ctx.email) {
						throw new Response(
							JSON.stringify({ error: "El correo aún no está configurado en EmDash." }),
							{ status: 503, headers: { "Content-Type": "application/json" } },
						);
					}

					const recipient =
						(await ctx.kv.get<string>("settings:recipientAddress")) || "info@webgae.com";
					const safeName = name.replace(/[\r\n]+/g, " ").trim();
					const text = [
						"Nuevo mensaje desde el formulario de contacto de webgae.com",
						"",
						`Nombre: ${safeName}`,
						`Email: ${email}`,
						`Empresa: ${company || "No indicada"}`,
						`Tipo de proyecto: ${projectType}`,
						"",
						"Mensaje:",
						message,
					].join("\n");

					await ctx.email.send({
						to: recipient,
						subject: `Contacto webgae: ${safeName}`,
						text,
					});
					return { success: true };
				},
			},
		},
	});
}

export default createPlugin;

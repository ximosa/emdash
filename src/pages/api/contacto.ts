import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

export const prerender = false;

const RESEND_ENDPOINT = "https://api.resend.com/emails";

// Sender on the domain verified in Resend (SPF/DKIM records live in
// Cloudflare DNS for webgae.com). Env var CONTACT_FROM overrides this.
const DEFAULT_FROM = "Web <noreply@webgae.com>";

// Destination inbox for contact form submissions.
// Env var CONTACT_TO overrides this default when set.
const DEFAULT_TO = "info@webgae.com";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NOMBRE_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_MENSAJE_LENGTH = 5000;
const MAX_EMPRESA_LENGTH = 100;
const MAX_TELEFONO_LENGTH = 30;

function jsonResponse(body: { ok: boolean; error?: string; id?: string }, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

/** Remove line breaks so user input cannot inject headers/subject lines. */
function cleanInline(value: string): string {
	return value.replace(/[\r\n]+/g, " ").trim();
}

function isNonEmptyString(value: unknown): value is string {
	return typeof value === "string" && value.trim().length > 0;
}

export const POST: APIRoute = async ({ request }) => {
	let payload: unknown;
	try {
		payload = await request.json();
	} catch {
		return jsonResponse({ ok: false, error: "El cuerpo debe ser JSON válido." }, 400);
	}

	if (!payload || typeof payload !== "object") {
		return jsonResponse({ ok: false, error: "El cuerpo debe ser un objeto JSON." }, 400);
	}

	const { nombre, email, mensaje, empresa, telefono, web } = payload as Record<string, unknown>;

	// Honeypot anti-spam ("web"): un campo relleno que el humano nunca ve.
	// Se responde como si todo hubiera ido bien y no se envía nada.
	if (typeof web === "string" && web.trim().length > 0) {
		return jsonResponse({ ok: true }, 200);
	}

	if (!isNonEmptyString(nombre) || nombre.trim().length > MAX_NOMBRE_LENGTH) {
		return jsonResponse(
			{ ok: false, error: `El campo "nombre" es obligatorio (máx. ${MAX_NOMBRE_LENGTH} caracteres).` },
			400,
		);
	}
	if (
		!isNonEmptyString(email) ||
		email.trim().length > MAX_EMAIL_LENGTH ||
		!EMAIL_PATTERN.test(email.trim())
	) {
		return jsonResponse({ ok: false, error: 'El campo "email" debe ser una dirección válida.' }, 400);
	}
	if (!isNonEmptyString(mensaje) || mensaje.trim().length > MAX_MENSAJE_LENGTH) {
		return jsonResponse(
			{ ok: false, error: `El campo "mensaje" es obligatorio (máx. ${MAX_MENSAJE_LENGTH} caracteres).` },
			400,
		);
	}
	// Campos opcionales del formulario profesional.
	if (empresa !== undefined && (typeof empresa !== "string" || empresa.trim().length > MAX_EMPRESA_LENGTH)) {
		return jsonResponse(
			{ ok: false, error: `El campo "empresa" supera los ${MAX_EMPRESA_LENGTH} caracteres.` },
			400,
		);
	}
	if (typeof telefono === "string" && telefono.trim().length > MAX_TELEFONO_LENGTH) {
		return jsonResponse(
			{ ok: false, error: `El campo "telefono" supera los ${MAX_TELEFONO_LENGTH} caracteres.` },
			400,
		);
	}

	const apiKey = env.RESEND_API_KEY;
	if (!apiKey) {
		console.error("[contacto] RESEND_API_KEY no está configurada en el Worker.");
		return jsonResponse({ ok: false, error: "El servicio de correo no está configurado." }, 500);
	}

	const from = env.CONTACT_FROM ?? DEFAULT_FROM;
	const to = env.CONTACT_TO ?? DEFAULT_TO;
	const nombreLimpio = cleanInline(nombre);
	const emailLimpio = email.trim();
	const empresaLimpia = typeof empresa === "string" ? cleanInline(empresa) : "";
	const telefonoLimpio = typeof telefono === "string" ? cleanInline(telefono) : "";

	let resendResponse: Response;
	try {
		resendResponse = await fetch(RESEND_ENDPOINT, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${apiKey}`,
				"Content-Type": "application/json",
				"Idempotency-Key": crypto.randomUUID(),
			},
			body: JSON.stringify({
				from,
				to: [to],
				reply_to: emailLimpio,
				subject: `Nuevo mensaje de contacto — ${nombreLimpio}`,
				text: [
					`Nombre: ${nombreLimpio}`,
					`Email: ${emailLimpio}`,
					...(empresaLimpia ? [`Empresa: ${empresaLimpia}`] : []),
					...(telefonoLimpio ? [`Teléfono: ${telefonoLimpio}`] : []),
					"",
					"Mensaje:",
					mensaje.trim(),
				].join("\n"),
			}),
		});
	} catch (error) {
		console.error(
			"[contacto] Error de red al llamar a Resend:",
			error instanceof Error ? error.message : "error desconocido",
		);
		return jsonResponse({ ok: false, error: "No se pudo enviar el mensaje. Inténtalo de nuevo más tarde." }, 500);
	}

	if (!resendResponse.ok) {
		// Log only the upstream status: never forward provider internals (or the key) to the client.
		console.error(`[contacto] Resend respondió con estado ${resendResponse.status}.`);
		return jsonResponse({ ok: false, error: "No se pudo enviar el mensaje. Inténtalo de nuevo más tarde." }, 500);
	}

	let id: string | undefined;
	try {
		const data = (await resendResponse.json()) as { id?: unknown };
		if (typeof data.id === "string") id = data.id;
	} catch {
		// Resend accepted the email; a non-JSON body does not change the outcome.
	}

	return jsonResponse({ ok: true, ...(id ? { id } : {}) }, 200);
};

import { useEffect, useState, type FormEvent } from "react";

const pluginApi = "/_emdash/api/plugins/webgae-contact-form";

interface PluginStatus {
	recipientAddress: string;
	resendConfigured: boolean;
}

function ContactFormSettings() {
	const [recipient, setRecipient] = useState("info@webgae.com");
	const [resendConfigured, setResendConfigured] = useState(false);
	const [message, setMessage] = useState("Cargando configuración…");
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		fetch(`${pluginApi}/status`)
			.then(async (response) => {
				if (!response.ok) throw new Error("No se pudo cargar la configuración.");
				return (await response.json()) as PluginStatus;
			})
			.then((status) => {
				setRecipient(status.recipientAddress);
				setResendConfigured(status.resendConfigured);
				setMessage("");
			})
			.catch((error: unknown) => {
				setMessage(error instanceof Error ? error.message : "Error al cargar.");
			});
	}, []);

	async function saveSettings(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setMessage("");
		try {
			const response = await fetch(`${pluginApi}/settings/save`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ recipientAddress: recipient }),
			});
			const result = (await response.json()) as { error?: string };
			if (!response.ok) throw new Error(result.error || "No se pudo guardar.");
			setMessage("Correo destinatario guardado.");
		} catch (error) {
			setMessage(error instanceof Error ? error.message : "Error al guardar.");
		} finally {
			setSaving(false);
		}
	}

	return (
		<section style={{ maxWidth: 720, padding: 24 }}>
			<h1>Formulario de contacto</h1>
			<p>
				El formulario público está en <a href="/contacto" target="_blank" rel="noreferrer">/contacto</a>.
			</p>

			<form onSubmit={saveSettings} style={{ display: "grid", gap: 12, maxWidth: 440 }}>
				<label htmlFor="contact-recipient">Correo que recibirá los mensajes</label>
				<input
					id="contact-recipient"
					type="email"
					required
					value={recipient}
					onChange={(event) => setRecipient(event.currentTarget.value)}
				/>
				<button type="submit" disabled={saving}>
					{saving ? "Guardando…" : "Guardar"}
				</button>
			</form>

			<p role="status" aria-live="polite">{message}</p>
			<h2>Envío de correo</h2>
			{resendConfigured ? (
				<p>Resend está configurado. Selecciona webgae-contact-form en Ajustes → Email.</p>
			) : (
				<p>
					Para enviar correos reales, configura los secretos RESEND_API_KEY y CONTACT_FROM en el
					entorno de Cloudflare. En desarrollo local, EmDash puede registrar los mensajes en la
					terminal sin enviarlos.
				</p>
			)}
		</section>
	);
}

export const pages = {
	"/settings": ContactFormSettings,
};

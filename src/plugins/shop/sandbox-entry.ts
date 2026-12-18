import type { PluginContext, SandboxedPlugin, SandboxedRouteContext } from "emdash/plugin";
import { z } from "astro/zod";

const API_LIVE = "https://api-m.paypal.com";
const API_SANDBOX = "https://api-m.sandbox.paypal.com";

type CartLine = { slug: string; qty: number };

/** Minimal shape of the standard-format route context we rely on. */
type RouteCtx<TInput> = Omit<SandboxedRouteContext, "input"> & {
	input: TInput;
};

/**
 * Admin routes have no input schema, so the parsed body is not always
 * pre-populated. Fall back to reading the request ourselves when available.
 */
async function readBody(routeCtx: RouteCtx<unknown>): Promise<unknown> {
	const req = routeCtx.request as SandboxedRouteContext["request"] & {
		json?: () => Promise<unknown>;
	};
	if (typeof req.json !== "function") return null;
	try {
		return await req.json();
	} catch {
		return null;
	}
}

type Product = {
	slug: string;
	title: string;
	price: number;
	available: boolean;
};

/** Money is handled in integer cents everywhere to avoid float drift. */
function toCents(value: unknown): number {
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n) || n < 0) return 0;
	return Math.round(n * 100);
}

function formatAmount(cents: number, currency: string): string {
	return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
}

async function getConfig(ctx: PluginContext) {
	const [clientId, clientSecret, mode, currency] = await Promise.all([
		ctx.kv.get<string>("settings:paypalClientId"),
		ctx.kv.get<string>("settings:paypalClientSecret"),
		ctx.kv.get<string>("settings:paypalMode"),
		ctx.kv.get<string>("settings:currency"),
	]);

	return {
		clientId: clientId ?? "",
		clientSecret: clientSecret ?? "",
		base: mode === "live" ? API_LIVE : API_SANDBOX,
		currency: (currency || "EUR").toUpperCase(),
		configured: Boolean(clientId && clientSecret),
	};
}

async function paypalToken(ctx: PluginContext, base: string): Promise<string> {
	const { clientId, clientSecret } = await getConfig(ctx);
	const basic = btoa(`${clientId}:${clientSecret}`);

	const res = await ctx.http!.fetch(`${base}/v1/oauth2/token`, {
		method: "POST",
		headers: {
			Authorization: `Basic ${basic}`,
			"Content-Type": "application/x-www-form-urlencoded",
		},
		body: "grant_type=client_credentials",
	});

	if (!res.ok) {
		ctx.log.error("PayPal token request failed", { status: res.status });
		throw new Response(JSON.stringify({ error: "No se pudo autenticar con PayPal" }), {
			status: 502,
			headers: { "Content-Type": "application/json" },
		});
	}

	const data = (await res.json()) as { access_token: string };
	return data.access_token;
}

/**
 * Reads the product catalogue straight from the CMS.
 * Prices are resolved here and never taken from the client payload,
 * so a tampered cart cannot change what the customer is charged.
 */
async function loadProducts(ctx: PluginContext): Promise<Product[]> {
	const items: Array<{ slug?: string; id: string; data: unknown }> = [];
	let cursor: string | undefined;

	do {
		const page = await ctx.content!.list("products", {
			where: { status: "published" },
			limit: 100,
			cursor,
		});
		items.push(...page.items);
		cursor = page.hasMore ? page.cursor : undefined;
	} while (cursor);

	return items.map((item) => {
		const data = item.data as Record<string, unknown>;
		return {
			slug: item.slug ?? item.id,
			title: typeof data.title === "string" ? data.title : item.id,
			price: toCents(data.price),
			available: data.available !== false,
		};
	});
}

function buildCart(catalogue: Product[], lines: CartLine[]) {
	const bySlug = new Map(catalogue.map((p) => [p.slug, p]));
	const resolved: Array<{ slug: string; title: string; unit: number; qty: number }> = [];

	for (const line of lines) {
		const product = bySlug.get(line.slug);
		if (!product) {
			throw new Response(JSON.stringify({ error: `Producto no encontrado: ${line.slug}` }), {
				status: 400,
				headers: { "Content-Type": "application/json" },
			});
		}
		if (!product.available) {
			throw new Response(
				JSON.stringify({ error: `${product.title} no esta disponible` }),
				{ status: 400, headers: { "Content-Type": "application/json" } },
			);
		}
		const qty = Math.max(1, Math.min(99, Math.floor(line.qty) || 1));
		resolved.push({ slug: product.slug, title: product.title, unit: product.price, qty });
	}

	const total = resolved.reduce((sum, item) => sum + item.unit * item.qty, 0);
	return { items: resolved, total };
}

const plugin: SandboxedPlugin = {
	hooks: {},

	routes: {
		"paypal/create-order": {
			public: true,
			input: z.object({
				items: z
					.array(
						z.object({
							slug: z.string().min(1),
							qty: z.number().int().min(1).max(99),
						}),
					)
					.min(1),
			}),
			handler: async (
				routeCtx: RouteCtx<{ items: CartLine[] }>,
				ctx: PluginContext,
			) => {
				const config = await getConfig(ctx);
				if (!config.configured) {
					return {
						ok: false,
						error:
							"Tienda sin configurar. Anade las credenciales de PayPal en Admin > Tienda.",
					};
				}

				const catalogue = await loadProducts(ctx);
				const { items, total } = buildCart(catalogue, routeCtx.input.items);
				if (total <= 0) {
					return { ok: false, error: "El carrito esta vacio" };
				}

				const token = await paypalToken(ctx, config.base);
				const value = (total / 100).toFixed(2);
				const returnUrl = new URL("/carrito", routeCtx.request.url);
				const cancelUrl = new URL("/carrito?cancelado=1", routeCtx.request.url);

				const res = await ctx.http!.fetch(`${config.base}/v2/checkout/orders`, {
					method: "POST",
					headers: {
						Authorization: `Bearer ${token}`,
						"Content-Type": "application/json",
						"PayPal-Request-Id": `emdash-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
					},
					body: JSON.stringify({
						intent: "CAPTURE",
						purchase_units: [
							{
								reference_id: `emdash-${Date.now()}`,
								application_context: {
									return_url: returnUrl.toString(),
									cancel_url: cancelUrl.toString(),
									user_action: "PAY_NOW",
								},
								amount: {
									currency_code: config.currency,
									value,
									breakdown: {
										item_total: {
											currency_code: config.currency,
											value,
										},
									},
								},
								items: items.map((item) => ({
									name: item.title.slice(0, 127),
									quantity: String(item.qty),
									unit_amount: {
										currency_code: config.currency,
										value: (item.unit / 100).toFixed(2),
									},
								})),
							},
						],
					}),
				});

				if (!res.ok) {
					const detail = await res.text();
					ctx.log.error("PayPal create order failed", { status: res.status, detail });
					return { ok: false, error: "PayPal rechazo la orden" };
				}

				const order = (await res.json()) as {
					id: string;
					links?: Array<{ rel: string; href: string }>;
				};
				const approve = order.links?.find((l) => l.rel === "approve")?.href ?? null;

				// Stash the verified cart so capture can rebuild the receipt.
				await ctx.storage.orders!.put(`pending_${order.id}`, {
					status: "pending",
					paypalOrderId: order.id,
					items,
					total,
					currency: config.currency,
					createdAt: new Date().toISOString(),
				});

				return { ok: true, orderId: order.id, approveUrl: approve, total };
			},
		},

		"paypal/capture": {
			public: true,
			input: z.object({ orderId: z.string().min(1) }),
			handler: async (routeCtx: RouteCtx<{ orderId: string }>, ctx: PluginContext) => {
				const config = await getConfig(ctx);
				if (!config.configured) {
					return { ok: false, error: "Tienda sin configurar" };
				}

				const pendingId = `pending_${routeCtx.input.orderId}`;
				const pending = (await ctx.storage.orders!.get(pendingId)) as
					| {
							items: Array<{ slug: string; title: string; unit: number; qty: number }>;
							total: number;
					  }
					| null;

				if (!pending) {
					return { ok: false, error: "Orden no encontrada o ya procesada" };
				}

				const token = await paypalToken(ctx, config.base);
				const res = await ctx.http!.fetch(
					`${config.base}/v2/checkout/orders/${encodeURIComponent(routeCtx.input.orderId)}/capture`,
					{
						method: "POST",
						headers: {
							Authorization: `Bearer ${token}`,
							"Content-Type": "application/json",
						},
					},
				);

				if (!res.ok) {
					const detail = await res.text();
					ctx.log.error("PayPal capture failed", { status: res.status, detail });
					return { ok: false, error: "No se pudo confirmar el pago" };
				}

				const captured = (await res.json()) as {
					purchase_units?: Array<{
						payments?: {
							captures?: Array<{ id: string; status: string }>;
						};
					}>;
				};
				const capture =
					captured.purchase_units?.[0]?.payments?.captures?.[0] ?? null;

				const email =
					((captured as unknown as { payer_email?: string })?.payer_email as
						| string
						| undefined) ?? null;

				await ctx.storage.orders!.put(routeCtx.input.orderId, {
					status: capture?.status === "COMPLETED" ? "paid" : "pending",
					paypalOrderId: routeCtx.input.orderId,
					captureId: capture?.id ?? null,
					email,
					items: pending.items,
					total: pending.total,
					currency: config.currency,
					createdAt: new Date().toISOString(),
				});
				await ctx.storage.orders!.delete(pendingId);

				return {
					ok: true,
					orderId: routeCtx.input.orderId,
					status: capture?.status ?? "UNKNOWN",
					total: formatAmount(pending.total, config.currency),
				};
			},
		},

		admin: {
			handler: async (routeCtx: RouteCtx<unknown>, ctx: PluginContext) => {
				const raw = (routeCtx.input ?? (await readBody(routeCtx))) as {
					type?: string;
					page?: string;
					page_path?: string;
					action_id?: string;
					values?: Record<string, unknown>;
				} | null;

				// The admin identifies the active page through one of these keys.
				const page = raw?.page ?? raw?.page_path ?? "";
				const interaction = raw ?? { type: "page_load" };

				// ---------- Orders page ----------
				if (page === "/pedidos" || page === "/orders" || page.endsWith("pedidos")) {
					const result = await ctx.storage.orders!.query({
						orderBy: { createdAt: "desc" },
						limit: 100,
					});

					const paid = result.items.filter(
						(i) => (i.data as { status?: string }).status === "paid",
					);
					const revenue = paid.reduce(
						(sum, i) => sum + Number((i.data as { total?: number }).total ?? 0),
						0,
					);

					if (result.items.length === 0) {
						return {
							blocks: [
								{ type: "header", text: "Pedidos" },
								{
									type: "banner",
									title: "Aun no hay pedidos",
									description: "Los pedidos pagados apareceran aqui.",
									variant: "default",
								},
							],
						};
					}

					return {
						blocks: [
							{ type: "header", text: "Pedidos" },
							{
								type: "stats",
								stats: [
									{ label: "Pedidos pagados", value: String(paid.length) },
									{ label: "Ingresos", value: formatAmount(revenue, "EUR") },
									{ label: "Total", value: String(result.items.length) },
								],
							},
							{
								type: "table",
								block_id: "orders",
								columns: [
									{ key: "order", label: "Pedido", format: "text" },
									{ key: "items", label: "Articulos", format: "text" },
									{ key: "total", label: "Total", format: "text" },
									{ key: "status", label: "Estado", format: "badge" },
									{ key: "createdAt", label: "Fecha", format: "relative_time" },
								],
								rows: result.items.map((item) => {
									const d = item.data as {
										items?: Array<{ title: string; qty: number }>;
										total?: number;
										status?: string;
										createdAt?: string;
									};
									return {
										order: item.id,
										items: (d.items ?? [])
											.map((p) => `${p.qty}x ${p.title}`)
											.join(", "),
										total: formatAmount(
											Number(d.total ?? 0),
											String(
												(item.data as { currency?: string }).currency ?? "EUR",
											),
										),
										status: d.status ?? "pending",
										createdAt: d.createdAt ?? "",
									};
								}),
							},
						],
					};
				}

				// ---------- Settings page ----------
				if (
					page === "/configuracion-tienda" ||
					page === "/configuracion" ||
					page === "/settings" ||
					page.endsWith("configuracion-tienda")
				) {
					if (interaction.type === "form_submit") {
						const values = interaction.values ?? {};
						for (const [key, value] of Object.entries(values)) {
							// Keep an existing secret when the masked field is left blank.
							if (value === "" || value === undefined || value === null) continue;
							await ctx.kv.set(`settings:${key}`, value);
						}
						return {
							blocks: [
								{ type: "header", text: "Configuracion de la tienda" },
								{
									type: "banner",
									title: "Guardado",
									description: "Los cambios se aplicaron correctamente.",
									variant: "default",
								},
								...(await buildSettingsBlocks(ctx)),
							],
							toast: { message: "Configuracion guardada", type: "success" },
						};
					}

					return { blocks: await buildSettingsBlocks(ctx) };
				}

				return { blocks: [] };
			},
		},
	},
};

export default plugin;

async function buildSettingsBlocks(ctx: PluginContext) {
	const [clientId, mode, currency] = await Promise.all([
		ctx.kv.get<string>("settings:paypalClientId"),
		ctx.kv.get<string>("settings:paypalMode"),
		ctx.kv.get<string>("settings:currency"),
	]);

	return [
		{ type: "header", text: "Configuracion de la tienda" },
		{
			type: "banner",
			title: "Credenciales de PayPal",
			description:
				"Obtenerlas en developer.paypal.com. Usa el Client ID de la app. El secret se guarda en el almacenamiento del plugin y no se vuelve a mostrar.",
			variant: "default",
		},
		{
			type: "form",
			block_id: "shop-settings",
			fields: [
				{
					type: "text_input",
					action_id: "paypalClientId",
					label: "PayPal Client ID",
					initial_value: clientId ?? "",
				},
				{
					type: "secret_input",
					action_id: "paypalClientSecret",
					label: "PayPal Client Secret",
					description: "Dejalo vacio para mantener el valor actual.",
				},
				{
					type: "select",
					action_id: "paypalMode",
					label: "Modo",
					initial_value: mode ?? "sandbox",
					options: [
						{ label: "Sandbox (pruebas)", value: "sandbox" },
						{ label: "Produccion", value: "live" },
					],
				},
				{
					type: "text_input",
					action_id: "currency",
					label: "Moneda (ISO 4217)",
					initial_value: currency ?? "EUR",
				},
			],
			submit: { label: "Guardar", action_id: "save_shop_settings" },
		},
	];
}

import type { PluginDescriptor } from "emdash";

const pluginId = "webgae-shop";

export function shopPlugin(entrypoint: string): PluginDescriptor {
	return {
		id: pluginId,
		version: "1.0.0",
		format: "standard",
		entrypoint,
		options: {},
		capabilities: ["content:read", "network:request"],
		allowedHosts: ["api-m.paypal.com", "api-m.sandbox.paypal.com"],
		storage: {
			orders: {
				indexes: ["status", "createdAt", "paypalOrderId", "email"],
			},
		},
		adminPages: [
			{ path: "/pedidos", label: "Pedidos", icon: "cart" },
			{ path: "/configuracion-tienda", label: "Tienda", icon: "settings" },
		],
	};
}

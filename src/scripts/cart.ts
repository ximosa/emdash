export const CART_KEY = "webgae:cart";
export const PLUGIN_ID = "webgae-shop";

export type CartItem = { slug: string; title: string; price: number; qty: number };

export function readCart(): CartItem[] {
	try {
		const raw = localStorage.getItem(CART_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(
			(i: CartItem) =>
				i && typeof i.slug === "string" && typeof i.price === "number" && i.qty > 0,
		);
	} catch {
		return [];
	}
}

export function writeCart(items: CartItem[]): void {
	localStorage.setItem(CART_KEY, JSON.stringify(items));
}

export function addToCart(item: CartItem): void {
	const items = readCart();
	const existing = items.find((i) => i.slug === item.slug);
	if (existing) {
		existing.qty = Math.min(99, existing.qty + item.qty);
	} else {
		items.push(item);
	}
	writeCart(items);
	notify();
}

export function setQty(slug: string, qty: number): void {
	let items = readCart();
	if (qty <= 0) {
		items = items.filter((i) => i.slug !== slug);
	} else {
		items = items.map((i) =>
			i.slug === slug ? { ...i, qty: Math.min(99, qty) } : i,
		);
	}
	writeCart(items);
	notify();
}

export function clearCart(): void {
	localStorage.removeItem(CART_KEY);
	notify();
}

export function cartCount(): number {
	return readCart().reduce((n, i) => n + i.qty, 0);
}

export function cartTotal(): number {
	return readCart().reduce((n, i) => n + i.price * i.qty, 0);
}

function notify(): void {
	window.dispatchEvent(new CustomEvent("cart:change"));
}

export function money(value: number, currency = "EUR"): string {
	try {
		return new Intl.NumberFormat("es-ES", {
			style: "currency",
			currency,
		}).format(value);
	} catch {
		return `${value.toFixed(2)} ${currency}`;
	}
}

export async function callPlugin<T>(route: string, body: unknown): Promise<T> {
	const res = await fetch(`/_emdash/api/plugins/${PLUGIN_ID}/${route}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

	if (!res.ok) {
		let message = `Error ${res.status}`;
		try {
			const data = (await res.json()) as { error?: string };
			if (data?.error) message = data.error;
		} catch {
			/* keep the status-based message */
		}
		throw new Error(message);
	}

	return (await res.json()) as T;
}

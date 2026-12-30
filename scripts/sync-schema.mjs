/**
 * Aplica los campos de `seed/seed.json` a una colección de una instancia EmDash
 * ya desplegada, sin borrar ni sobrescribir contenido existente.
 *
 * Uso:
 *   node scripts/sync-schema.mjs --url https://my-emdash-site.ximosa.workers.dev --token ec_pat_xxx
 *   node scripts/sync-schema.mjs --token ec_pat_xxx            # usa la URL por defecto
 *   node scripts/sync-schema.mjs --url http://localhost:4321 --token ec_pat_xxx --collection pages
 *
 * El token se crea en el admin: Ajustes -> API tokens (scope `admin` o `schema:manage` + `schema:read`).
 */
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

function arg(name, fallback) {
	const i = process.argv.indexOf(`--${name}`);
	return i >= 0 ? process.argv[i + 1] : fallback;
}

function storedToken(baseUrl) {
	const file = join(homedir(), ".config", "emdash", "auth.json");
	if (!existsSync(file)) return undefined;
	try {
		const store = JSON.parse(readFileSync(file, "utf8"));
		const origin = new URL(baseUrl).origin;
		const entry = store[origin] ?? Object.values(store).find((e) => e?.url === origin);
		return entry?.accessToken;
	} catch {
		return undefined;
	}
}

const url = arg("url", "https://my-emdash-site.ximosa.workers.dev").replace(/\/+$/, "");
const BASE = `${url}/_emdash/api`;
const TOKEN = arg("token", process.env.EMDASH_TOKEN) || storedToken(url);
const COLLECTION = arg("collection", "pages");
const UPDATE_EXISTING = process.argv.includes("--update-existing");

if (!TOKEN) {
	console.error(
		"No hay token. Primero ejecuta: npx emdash login --url " +
			url +
			"\nO pasa --token ec_pat_... (creado en el admin -> Ajustes -> API tokens).",
	);
	process.exit(1);
}

const headers = {
	Authorization: `Bearer ${TOKEN}`,
	"Content-Type": "application/json",
};

const seed = JSON.parse(readFileSync("seed/seed.json", "utf8"));
const collection = seed.collections.find((c) => c.slug === COLLECTION);
if (!collection) {
	console.error(`No existe la colección "${COLLECTION}" en seed/seed.json`);
	process.exit(1);
}

const listRes = await fetch(`${BASE}/schema/collections/${COLLECTION}/fields`, { headers });
if (!listRes.ok) {
	console.error(`Error listando campos (${listRes.status}): ${await listRes.text()}`);
	process.exit(1);
}
const listJson = await listRes.json();
const existingFields = listJson.data?.items ?? listJson.data?.fields ?? [];
const existing = new Map(existingFields.map((f) => [f.slug, f]));
console.log(`Campos existentes en "${COLLECTION}": ${[...existing.keys()].join(", ")}`);

let created = 0;
let updated = 0;
for (const field of collection.fields) {
	const body = {
		slug: field.slug,
		label: field.label,
		type: field.type,
		required: field.required ?? false,
		searchable: field.searchable ?? false,
	};
	if (field.validation) body.validation = field.validation;
	if (field.options) body.options = field.options;

	if (existing.has(field.slug)) {
		if (!UPDATE_EXISTING) continue;
		const current = existing.get(field.slug);
		const same =
			current.label === body.label &&
			current.type === body.type &&
			JSON.stringify(current.validation ?? null) === JSON.stringify(body.validation ?? null);
		if (same) continue;
		const res = await fetch(
			`${BASE}/schema/collections/${COLLECTION}/fields/${field.slug}`,
			{ method: "PUT", headers, body: JSON.stringify(body) },
		);
		if (!res.ok) {
			console.error(`ERROR actualizando ${field.slug} (${res.status}): ${await res.text()}`);
			process.exitCode = 1;
			continue;
		}
		updated++;
		console.log(`Actualizado: ${field.slug} (${field.type})`);
		continue;
	}

	const res = await fetch(`${BASE}/schema/collections/${COLLECTION}/fields`, {
		method: "POST",
		headers,
		body: JSON.stringify(body),
	});
	if (!res.ok) {
		console.error(`ERROR creando ${field.slug} (${res.status}): ${await res.text()}`);
		process.exitCode = 1;
		continue;
	}
	created++;
	console.log(`Creado: ${field.slug} (${field.type})`);
}
console.log(`Listo. ${created} creados, ${updated} actualizados en ${BASE}`);

/**
 * Visual hierarchy enhancement for the EmDash Admin page editor
 * (`/_emdash/admin/content/pages/<id>` and `/new`).
 *
 * Pure CSS (using EmDash/Kumo design tokens so light and dark modes work natively)
 * plus a lightweight, React-safe client script that:
 * - Groups contiguous fields by section with distinct accent colors
 * - Renders clear section headers (icon, title, live preview snippet, field/item count)
 * - Starts every section collapsed by default (all closed on open)
 * - Provides a sticky quick-jump index with Expand All / Collapse All controls
 * - Highlights the entire active section on hover, focus-within, or scroll
 * - Never changes field slugs, form submission, autosave, or DB/API schema
 */

export const ADMIN_PAGE_SECTIONS_CSS = /* css */ `
/* ---------- Scope: only active on /_emdash/admin/content/pages/... ---------- */
.emdash-editor-page[data-ep-active="true"] {
	display: flex;
	flex-direction: column;
	gap: 0;
	padding-inline: clamp(0.75rem, 2.5vw, 1.5rem);
	padding-top: 0.75rem !important;
	padding-bottom: 4rem !important;
	max-width: 56rem !important;
}

.emdash-editor-page[data-ep-active="true"] > :not(.ep-toolbar) {
	margin-block: 0 !important;
}

.emdash-editor-page[data-ep-active="true"] > .ep-toolbar {
	order: -10;
	position: sticky;
	top: var(--emdash-editor-sticky-top, 0px);
	z-index: 20;
	margin-inline: -0.25rem;
	margin-bottom: 1rem;
	padding: 0.625rem 0.75rem;
	border-radius: 12px;
	border: 1px solid var(--color-kumo-line);
	background: color-mix(in srgb, var(--color-kumo-elevated) 92%, transparent);
	backdrop-filter: blur(10px);
	-webkit-backdrop-filter: blur(10px);
	box-shadow: 0 4px 18px -10px rgba(0, 0, 0, 0.16);
}

[data-mode="dark"] .emdash-editor-page[data-ep-active="true"] > .ep-toolbar {
	background: color-mix(in srgb, var(--color-kumo-elevated) 90%, transparent);
	box-shadow: 0 6px 24px -10px rgba(0, 0, 0, 0.55);
}

.ep-toolbar-top {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 0.75rem;
	margin-bottom: 0.5rem;
	flex-wrap: wrap;
}

.ep-toolbar-meta {
	display: inline-flex;
	align-items: center;
	gap: 0.5rem;
	font-size: 0.75rem;
	font-weight: 500;
	color: var(--text-color-kumo-subtle);
	letter-spacing: 0.01em;
}

.ep-toolbar-count {
	display: inline-flex;
	align-items: center;
	padding: 0.125rem 0.5rem;
	border-radius: 999px;
	background: var(--color-kumo-tint);
	border: 1px solid var(--color-kumo-line);
	color: var(--text-color-kumo-default);
	font-variant-numeric: tabular-nums;
	font-size: 0.7rem;
	font-weight: 600;
}

.ep-toolbar-actions {
	display: inline-flex;
	align-items: center;
	gap: 0.375rem;
}

.ep-toolbar-btn {
	appearance: none;
	display: inline-flex;
	align-items: center;
	gap: 0.3rem;
	padding: 0.25rem 0.6rem;
	border-radius: 6px;
	border: 1px solid var(--color-kumo-line);
	background: var(--color-kumo-base);
	color: var(--text-color-kumo-default);
	font-size: 0.75rem;
	font-weight: 500;
	line-height: 1.25;
	cursor: pointer;
	transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
}

.ep-toolbar-btn:hover {
	background: var(--color-kumo-tint);
	border-color: var(--color-kumo-interact);
}

.ep-toolbar-btn:focus-visible {
	outline: 2px solid var(--color-kumo-focus);
	outline-offset: 2px;
}

.ep-toolbar-btn svg {
	width: 13px;
	height: 13px;
	opacity: 0.75;
}

/* Quick-jump chips */
.ep-toc-list {
	display: flex;
	flex-wrap: wrap;
	gap: 0.35rem;
}

.ep-toc-chip {
	--ep-accent: #64748b;
	appearance: none;
	display: inline-flex;
	align-items: center;
	gap: 0.4rem;
	padding: 0.25rem 0.6rem;
	border-radius: 7px;
	border: 1px solid var(--color-kumo-line);
	background: var(--color-kumo-base);
	color: var(--text-color-kumo-subtle);
	font-size: 0.725rem;
	font-weight: 500;
	line-height: 1.25;
	cursor: pointer;
	transition:
		background-color 140ms ease,
		border-color 140ms ease,
		color 140ms ease,
		box-shadow 140ms ease;
}

.ep-toc-chip:hover {
	color: var(--text-color-kumo-default);
	border-color: color-mix(in srgb, var(--ep-accent) 45%, var(--color-kumo-line));
	background: color-mix(in srgb, var(--ep-accent) 7%, var(--color-kumo-base));
}

.ep-toc-chip:focus-visible {
	outline: 2px solid var(--ep-accent);
	outline-offset: 2px;
}

.ep-toc-chip[data-ep-open="true"] {
	color: var(--text-color-kumo-default);
	border-color: color-mix(in srgb, var(--ep-accent) 40%, var(--color-kumo-line));
	background: color-mix(in srgb, var(--ep-accent) 9%, var(--color-kumo-base));
}

.ep-toc-chip[data-ep-active="true"] {
	color: var(--text-color-kumo-strong);
	border-color: color-mix(in srgb, var(--ep-accent) 70%, var(--color-kumo-line));
	background: color-mix(in srgb, var(--ep-accent) 14%, var(--color-kumo-base));
	box-shadow: 0 0 0 1px color-mix(in srgb, var(--ep-accent) 22%, transparent);
	font-weight: 600;
}

[data-mode="dark"] .ep-toc-chip[data-ep-open="true"] {
	background: color-mix(in srgb, var(--ep-accent) 14%, var(--color-kumo-base));
}

[data-mode="dark"] .ep-toc-chip[data-ep-active="true"] {
	background: color-mix(in srgb, var(--ep-accent) 22%, var(--color-kumo-base));
}

.ep-toc-dot {
	width: 7px;
	height: 7px;
	border-radius: 999px;
	background: var(--ep-accent);
	flex-shrink: 0;
	opacity: 0.7;
	transition: transform 140ms ease, opacity 140ms ease;
}

.ep-toc-chip[data-ep-open="true"] .ep-toc-dot,
.ep-toc-chip[data-ep-active="true"] .ep-toc-dot {
	opacity: 1;
	transform: scale(1.18);
}

.ep-toc-chip-count {
	font-size: 0.65rem;
	font-variant-numeric: tabular-nums;
	opacity: 0.68;
}

/* ---------- Section color palette (light + dark tuned) ---------- */
[data-ep-section="general"]  { --ep-accent: #64748b; }
[data-ep-section="hero"]     { --ep-accent: #475bff; }
[data-ep-section="index"]    { --ep-accent: #7c3aed; }
[data-ep-section="cards"]    { --ep-accent: #059669; }
[data-ep-section="dark"]     { --ep-accent: #d97706; }
[data-ep-section="terminal"] { --ep-accent: #0891b2; }
[data-ep-section="cta"]      { --ep-accent: #e11d48; }
[data-ep-section="extra"]    { --ep-accent: #0f766e; }

/* Fallback palette for any future "Prefix · Field" sections */
[data-ep-palette="0"] { --ep-accent: #4f46e5; }
[data-ep-palette="1"] { --ep-accent: #c026d3; }
[data-ep-palette="2"] { --ep-accent: #ea580c; }
[data-ep-palette="3"] { --ep-accent: #0284c7; }
[data-ep-palette="4"] { --ep-accent: #16a34a; }

[data-mode="dark"] [data-ep-section="general"]  { --ep-accent: #94a3b8; }
[data-mode="dark"] [data-ep-section="hero"]     { --ep-accent: #7c8aff; }
[data-mode="dark"] [data-ep-section="index"]    { --ep-accent: #a78bfa; }
[data-mode="dark"] [data-ep-section="cards"]    { --ep-accent: #34d399; }
[data-mode="dark"] [data-ep-section="dark"]     { --ep-accent: #fbbf24; }
[data-mode="dark"] [data-ep-section="terminal"] { --ep-accent: #22d3ee; }
[data-mode="dark"] [data-ep-section="cta"]      { --ep-accent: #fb7185; }
[data-mode="dark"] [data-ep-section="extra"]    { --ep-accent: #2dd4bf; }

[data-mode="dark"] [data-ep-palette="0"] { --ep-accent: #818cf8; }
[data-mode="dark"] [data-ep-palette="1"] { --ep-accent: #e879f9; }
[data-mode="dark"] [data-ep-palette="2"] { --ep-accent: #fb923c; }
[data-mode="dark"] [data-ep-palette="3"] { --ep-accent: #38bdf8; }
[data-mode="dark"] [data-ep-palette="4"] { --ep-accent: #4ade80; }

/* ---------- Remove flat space-y-6 inside the grouped fields list ---------- */
.emdash-editor-page[data-ep-active="true"] [data-ep-fields-root="true"] > [data-editorial-field] {
	margin-block-start: 0 !important;
	margin-block-end: 0 !important;
}

/* ---------- Grouped field cards ---------- */
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-section] {
	--ep-bg: color-mix(in srgb, var(--ep-accent) 3.5%, var(--color-kumo-base));
	--ep-bg-active: color-mix(in srgb, var(--ep-accent) 6.5%, var(--color-kumo-base));
	--ep-header-bg: color-mix(in srgb, var(--ep-accent) 8.5%, var(--color-kumo-base));
	--ep-header-bg-active: color-mix(in srgb, var(--ep-accent) 13%, var(--color-kumo-base));
	--ep-border: color-mix(in srgb, var(--ep-accent) 22%, var(--color-kumo-line));
	--ep-border-active: color-mix(in srgb, var(--ep-accent) 52%, var(--color-kumo-line));
	--ep-badge-bg: color-mix(in srgb, var(--ep-accent) 12%, var(--color-kumo-base));
	--ep-badge-fg: color-mix(in srgb, var(--ep-accent) 76%, var(--text-color-kumo-default));

	display: flex;
	flex-direction: column;
	position: relative;
	background: var(--ep-bg);
	border-left: 4px solid color-mix(in srgb, var(--ep-accent) 75%, transparent);
	border-right: 1px solid var(--ep-border);
	padding: 0.75rem 1.125rem;
	transition:
		background-color 160ms ease,
		border-color 160ms ease,
		box-shadow 160ms ease;
	scroll-margin-top: 7.5rem;
}

[data-mode="dark"] .emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-section] {
	--ep-bg: color-mix(in srgb, var(--ep-accent) 6%, var(--color-kumo-base));
	--ep-bg-active: color-mix(in srgb, var(--ep-accent) 10.5%, var(--color-kumo-base));
	--ep-header-bg: color-mix(in srgb, var(--ep-accent) 12%, var(--color-kumo-base));
	--ep-header-bg-active: color-mix(in srgb, var(--ep-accent) 18%, var(--color-kumo-base));
	--ep-border: color-mix(in srgb, var(--ep-accent) 26%, var(--color-kumo-line));
	--ep-border-active: color-mix(in srgb, var(--ep-accent) 58%, var(--color-kumo-line));
	--ep-badge-bg: color-mix(in srgb, var(--ep-accent) 18%, var(--color-kumo-base));
	--ep-badge-fg: color-mix(in srgb, var(--ep-accent) 82%, #ffffff);
}

/* Gap between separate section cards */
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pos="start"]:not([data-ep-first="true"]),
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pos="single"]:not([data-ep-first="true"]) {
	margin-top: 0.875rem !important;
}

/* First field of a section (contains the header) */
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pos="start"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pos="single"] {
	padding-top: 0;
	border-top: 1px solid var(--ep-border);
	border-top-left-radius: 10px;
	border-top-right-radius: 10px;
}

/* Last field of a section */
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pos="end"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pos="single"] {
	padding-bottom: 1.125rem;
	border-bottom: 1px solid var(--ep-border);
	border-bottom-left-radius: 10px;
	border-bottom-right-radius: 10px;
}

/* Subtle horizontal divider between consecutive fields in the same section */
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pos="middle"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pos="end"] {
	border-top: 1px dashed color-mix(in srgb, var(--ep-accent) 16%, var(--color-kumo-line));
}

/* Active / Hover highlighting across the whole section */
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-hovered="true"] {
	background: var(--ep-bg-active);
	border-left-color: var(--ep-accent);
	border-right-color: var(--ep-border-active);
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-hovered="true"][data-ep-pos="start"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-hovered="true"][data-ep-pos="single"] {
	border-top-color: var(--ep-border-active);
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-hovered="true"][data-ep-pos="end"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-hovered="true"][data-ep-pos="single"] {
	border-bottom-color: var(--ep-border-active);
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-focused="true"] {
	background: var(--ep-bg-active);
	border-left-color: var(--ep-accent);
	border-right-color: var(--ep-border-active);
	box-shadow: 0 2px 14px -8px color-mix(in srgb, var(--ep-accent) 40%, transparent);
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-focused="true"][data-ep-pos="start"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-focused="true"][data-ep-pos="single"] {
	border-top-color: var(--ep-border-active);
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-focused="true"][data-ep-pos="end"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-focused="true"][data-ep-pos="single"] {
	border-bottom-color: var(--ep-border-active);
}

/* ---------- Section Header (accordion button) ---------- */
.ep-section-header {
	order: -10;
	appearance: none;
	display: flex;
	align-items: center;
	gap: 0.7rem;
	width: calc(100% + 2.25rem);
	margin: 0 -1.125rem 0.875rem;
	padding: 0.7rem 0.95rem 0.7rem 0.85rem;
	border: 0;
	border-bottom: 1px solid color-mix(in srgb, var(--ep-accent) 18%, var(--color-kumo-line));
	border-top-left-radius: 6px;
	border-top-right-radius: 9px;
	background: var(--ep-header-bg);
	color: var(--text-color-kumo-default);
	text-align: left;
	cursor: pointer;
	transition: background-color 150ms ease, border-color 150ms ease;
}

.ep-section-header:hover {
	background: var(--ep-header-bg-active);
}

.ep-section-header:focus-visible {
	outline: 2px solid var(--ep-accent);
	outline-offset: -2px;
}

[data-ep-focused="true"] > .ep-section-header,
[data-ep-hovered="true"] > .ep-section-header {
	background: var(--ep-header-bg-active);
}

.ep-section-icon {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 1.9rem;
	height: 1.9rem;
	border-radius: 7px;
	background: var(--ep-badge-bg);
	color: var(--ep-badge-fg);
	border: 1px solid color-mix(in srgb, var(--ep-accent) 26%, transparent);
	flex-shrink: 0;
}

.ep-section-icon svg {
	width: 16px;
	height: 16px;
}

.ep-section-title-wrap {
	display: flex;
	flex-direction: column;
	min-width: 0;
	flex: 1;
	gap: 0.1rem;
}

.ep-section-title-row {
	display: flex;
	align-items: center;
	gap: 0.5rem;
	min-width: 0;
}

.ep-section-title {
	font-size: 0.9rem;
	font-weight: 600;
	letter-spacing: -0.01em;
	color: var(--text-color-kumo-strong);
	white-space: nowrap;
}

.ep-section-kicker {
	display: inline-flex;
	align-items: center;
	padding: 0.08rem 0.42rem;
	border-radius: 999px;
	background: var(--ep-badge-bg);
	color: var(--ep-badge-fg);
	font-size: 0.65rem;
	font-weight: 600;
	letter-spacing: 0.02em;
	text-transform: uppercase;
	white-space: nowrap;
}

.ep-section-preview {
	font-size: 0.75rem;
	color: var(--text-color-kumo-subtle);
	white-space: nowrap;
	overflow: hidden;
	text-overflow: ellipsis;
}

.ep-section-meta {
	display: inline-flex;
	align-items: center;
	gap: 0.4rem;
	flex-shrink: 0;
}

.ep-section-badge {
	display: inline-flex;
	align-items: center;
	padding: 0.15rem 0.5rem;
	border-radius: 999px;
	background: var(--color-kumo-base);
	border: 1px solid color-mix(in srgb, var(--ep-accent) 26%, var(--color-kumo-line));
	color: var(--ep-badge-fg);
	font-size: 0.6875rem;
	font-weight: 600;
	font-variant-numeric: tabular-nums;
	white-space: nowrap;
}

.ep-section-chevron {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 1.5rem;
	height: 1.5rem;
	color: var(--ep-badge-fg);
	transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
	flex-shrink: 0;
}

.ep-section-chevron svg {
	width: 16px;
	height: 16px;
}

[data-ep-collapsed="false"] > .ep-section-header .ep-section-chevron {
	transform: rotate(180deg);
}

/* ---------- Collapsed state (keeps React inputs mounted!) ---------- */
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"][data-ep-pos="middle"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"][data-ep-pos="end"] {
	display: none !important;
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"][data-ep-pos="start"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"][data-ep-pos="single"] {
	padding-bottom: 0 !important;
	border-bottom: 1px solid var(--ep-border);
	border-bottom-left-radius: 10px;
	border-bottom-right-radius: 10px;
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"][data-ep-hovered="true"][data-ep-pos="start"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"][data-ep-hovered="true"][data-ep-pos="single"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"][data-ep-focused="true"][data-ep-pos="start"],
.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"][data-ep-focused="true"][data-ep-pos="single"] {
	border-bottom-color: var(--ep-border-active);
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"] > .ep-section-header {
	margin-bottom: 0;
	border-bottom: 0;
	border-bottom-left-radius: 6px;
	border-bottom-right-radius: 9px;
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-collapsed="true"] > :not(.ep-section-header) {
	display: none !important;
}

/* Smooth highlight pulse when jumping from quick index */
@keyframes ep-jump-pulse {
	0%   { box-shadow: 0 0 0 0 color-mix(in srgb, var(--ep-accent) 48%, transparent); }
	50%  { box-shadow: 0 0 0 5px color-mix(in srgb, var(--ep-accent) 18%, transparent); }
	100% { box-shadow: 0 0 0 0 transparent; }
}

.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-pulse="true"] {
	animation: ep-jump-pulse 700ms ease;
}

@media (max-width: 640px) {
	.emdash-editor-page[data-ep-active="true"] > .ep-toolbar {
		padding: 0.5rem 0.6rem;
	}
	.ep-section-header {
		gap: 0.5rem;
		padding: 0.6rem 0.7rem;
	}
	.ep-section-kicker {
		display: none;
	}
	.ep-section-preview {
		display: none;
	}
}

@media (prefers-reduced-motion: reduce) {
	.emdash-editor-page[data-ep-active="true"] [data-editorial-field][data-ep-section],
	.ep-section-header,
	.ep-section-chevron,
	.ep-toc-chip,
	.ep-toc-dot,
	.ep-toolbar-btn {
		transition: none !important;
		animation: none !important;
	}
}
`;

export const ADMIN_PAGE_SECTIONS_JS = /* js */ `
(() => {
	const PAGE_EDIT_RE = /^\\/_emdash\\/admin\\/content\\/pages\\/[^/?#]+/;

	const SECTION_DEFS = {
		general: {
			title: "Información básica",
			kicker: "Base",
			icon: "file",
			previewFields: ["title"],
		},
		hero: {
			title: "Hero",
			kicker: "Portada",
			icon: "spark",
			previewFields: ["hero_title", "hero_eyebrow"],
		},
		index: {
			title: "Panel índice",
			kicker: "Índice",
			icon: "list",
			previewFields: ["index_label"],
		},
		cards: {
			title: "Sección tarjetas",
			kicker: "Grid",
			icon: "grid",
			previewFields: ["section_title", "section_eyebrow"],
		},
		dark: {
			title: "Banda oscura",
			kicker: "Ventajas",
			icon: "moon",
			previewFields: ["dark_title", "dark_eyebrow"],
		},
		terminal: {
			title: "Terminal",
			kicker: "Demo",
			icon: "terminal",
			previewFields: ["terminal_title", "terminal_command"],
		},
		cta: {
			title: "CTA",
			kicker: "Acción",
			icon: "bolt",
			previewFields: ["cta_title", "cta_label"],
		},
		extra: {
			title: "Contenido extra",
			kicker: "Opcional",
			icon: "doc",
			previewFields: ["subtitle"],
		},
	};

	const ICON_PATHS = {
		file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/>',
		spark: '<path d="M12 2l2.1 6.4L20.5 10.5l-6.4 2.1L12 19l-2.1-6.4L3.5 10.5l6.4-2.1L12 2z"/>',
		list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
		grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
		moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"/>',
		terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
		bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
		doc: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/>',
		chevron: '<polyline points="6 9 12 15 18 9"/>',
		expand: '<polyline points="7 13 12 18 17 13"/><polyline points="7 6 12 11 17 6"/>',
		collapse: '<polyline points="17 11 12 6 7 11"/><polyline points="17 18 12 13 7 18"/>',
		layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
	};

	const PALETTE_COUNT = 5;
	let fallbackColorMap = new Map();
	let activeRouteKey = "";
	let collapsedState = new Map(); // groupId -> boolean (default: true = all collapsed)
	let groupsCache = []; // current [{ id, sectionKey, title, kicker, icon, palette, els }]
	let activeGroupId = null;
	let focusedGroupId = null;
	let hoveredGroupId = null;
	let syncScheduled = false;
	let pendingAutoField = null;
	let activeListenersRoot = null;
	let previewTimer = null;

	function isPagesEditorRoute() {
		return PAGE_EDIT_RE.test(window.location.pathname);
	}

	function createSvg(iconName) {
		const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
		svg.setAttribute("viewBox", "0 0 24 24");
		svg.setAttribute("fill", "none");
		svg.setAttribute("stroke", "currentColor");
		svg.setAttribute("stroke-width", "1.8");
		svg.setAttribute("stroke-linecap", "round");
		svg.setAttribute("stroke-linejoin", "round");
		svg.setAttribute("aria-hidden", "true");
		svg.innerHTML = ICON_PATHS[iconName] || ICON_PATHS.layers;
		return svg;
	}

	function getFieldLabelText(el) {
		const lbl = el.querySelector("label");
		if (!lbl) return "";
		return (lbl.textContent || "").trim();
	}

	function classifyField(slug, el) {
		if (slug === "title") return { sectionKey: "general", ...SECTION_DEFS.general };
		if (slug.startsWith("hero_")) return { sectionKey: "hero", ...SECTION_DEFS.hero };
		if (slug.startsWith("index_")) return { sectionKey: "index", ...SECTION_DEFS.index };
		if (slug.startsWith("section_") || slug === "cards") return { sectionKey: "cards", ...SECTION_DEFS.cards };
		if (slug.startsWith("dark_") || slug === "benefits") return { sectionKey: "dark", ...SECTION_DEFS.dark };
		if (slug.startsWith("terminal_")) return { sectionKey: "terminal", ...SECTION_DEFS.terminal };
		if (slug.startsWith("cta_")) return { sectionKey: "cta", ...SECTION_DEFS.cta };
		if (slug === "subtitle" || slug === "featured_image" || slug === "content") {
			return { sectionKey: "extra", ...SECTION_DEFS.extra };
		}

		// Automatic fallback for future "Prefix · Field" sections
		const labelText = getFieldLabelText(el);
		const sepIdx = labelText.indexOf("·");
		if (sepIdx > 0) {
			const prefix = labelText.slice(0, sepIdx).trim();
			const normKey = "custom-" + prefix.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
			if (!fallbackColorMap.has(normKey)) {
				fallbackColorMap.set(normKey, fallbackColorMap.size % PALETTE_COUNT);
			}
			return {
				sectionKey: normKey,
				title: prefix,
				kicker: "Sección",
				icon: "layers",
				palette: fallbackColorMap.get(normKey),
				previewFields: [],
			};
		}

		return { sectionKey: "extra", ...SECTION_DEFS.extra };
	}

	function getGroupPreview(group) {
		const candidates = group.previewFields || [];
		for (const slug of candidates) {
			const el = group.els.find((n) => n.dataset.editorialField === slug);
			if (!el) continue;
			const input = el.querySelector("input, textarea");
			if (input && typeof input.value === "string" && input.value.trim()) {
				const clean = input.value.replace(/\\s+/g, " ").trim();
				return clean.length > 72 ? clean.slice(0, 72) + "…" : clean;
			}
		}
		// Fallback: first non-empty text input or repeater summary
		for (const el of group.els) {
			const input = el.querySelector('input[type="text"], input:not([type]), textarea');
			if (input && typeof input.value === "string" && input.value.trim()) {
				const clean = input.value.replace(/\\s+/g, " ").trim();
				return clean.length > 72 ? clean.slice(0, 72) + "…" : clean;
			}
		}
		return "Sin contenido todavía";
	}

	function getGroupRepeaterCount(group) {
		let total = 0;
		for (const el of group.els) {
			const text = el.textContent || "";
			const m = text.match(/\\((\\d+)\\s+(?:item|items|elemento|elementos)\\)/i);
			if (m) total += Number(m[1]);
		}
		return total;
	}

	function countLabel(n, singular, plural) {
		return n + " " + (n === 1 ? singular : plural);
	}

	function applyCollapsedAttributes(group, isCollapsed) {
		const val = isCollapsed ? "true" : "false";
		for (const el of group.els) {
			el.setAttribute("data-ep-collapsed", val);
		}
		const header = group.els[0]?.querySelector(":scope > .ep-section-header");
		if (header) {
			header.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
		}
	}

	function updateActiveVisuals() {
		const page = document.querySelector(".emdash-editor-page");
		if (!page) return;
		for (const g of groupsCache) {
			const isHov = hoveredGroupId === g.id;
			const isFoc = focusedGroupId === g.id;
			for (const el of g.els) {
				if (isHov) el.setAttribute("data-ep-hovered", "true");
				else el.removeAttribute("data-ep-hovered");
				if (isFoc) el.setAttribute("data-ep-focused", "true");
				else el.removeAttribute("data-ep-focused");
			}
		}
		const toolbar = page.querySelector(":scope > .ep-toolbar");
		if (toolbar) {
			const openCount = groupsCache.filter((g) => !(collapsedState.get(g.id) ?? true)).length;
			const counter = toolbar.querySelector("[data-ep-open-count]");
			if (counter) {
				counter.textContent = openCount + " / " + groupsCache.length + " abiertas";
			}
			const chips = toolbar.querySelectorAll(".ep-toc-chip");
			chips.forEach((chip) => {
				const gid = chip.getAttribute("data-ep-target");
				const isOpen = !(collapsedState.get(gid) ?? true);
				chip.setAttribute("data-ep-open", isOpen ? "true" : "false");
				chip.setAttribute("data-ep-active", gid === (focusedGroupId || activeGroupId) ? "true" : "false");
			});
		}
	}

	function refreshPreviews() {
		for (const g of groupsCache) {
			const header = g.els[0]?.querySelector(":scope > .ep-section-header");
			if (!header) continue;
			const prevEl = header.querySelector(".ep-section-preview");
			if (prevEl) {
				const nextPrev = getGroupPreview(g);
				if (prevEl.textContent !== nextPrev) prevEl.textContent = nextPrev;
			}
			const badgeEl = header.querySelector("[data-ep-badge]");
			if (badgeEl) {
				const rep = getGroupRepeaterCount(g);
				const base = countLabel(g.els.length, "campo", "campos");
				const nextBadge = rep > 0 ? base + " · " + rep + " ít." : base;
				if (badgeEl.textContent !== nextBadge) badgeEl.textContent = nextBadge;
			}
		}
	}

	function setGroupCollapsed(groupId, collapsed) {
		const g = groupsCache.find((x) => x.id === groupId);
		if (!g) return;
		collapsedState.set(groupId, collapsed);
		applyCollapsedAttributes(g, collapsed);
		updateActiveVisuals();
		refreshPreviews();
	}

	function setAllCollapsed(collapsed) {
		for (const g of groupsCache) {
			collapsedState.set(g.id, collapsed);
			applyCollapsedAttributes(g, collapsed);
		}
		updateActiveVisuals();
		refreshPreviews();
	}

	function jumpToGroup(groupId) {
		const g = groupsCache.find((x) => x.id === groupId);
		if (!g) return;
		collapsedState.set(groupId, false);
		applyCollapsedAttributes(g, false);
		activeGroupId = groupId;
		updateActiveVisuals();
		const target = g.els[0];
		if (!target) return;
		const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
		target.removeAttribute("data-ep-pulse");
		void target.offsetWidth;
		target.setAttribute("data-ep-pulse", "true");
		setTimeout(() => target.removeAttribute("data-ep-pulse"), 750);
	}

	function buildHeaderButton(group) {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "ep-section-header";
		btn.setAttribute("data-ep-ui", "header");
		btn.setAttribute("data-ep-group-id", group.id);
		const isCollapsed = collapsedState.get(group.id) ?? true;
		btn.setAttribute("aria-expanded", isCollapsed ? "false" : "true");

		const iconBox = document.createElement("span");
		iconBox.className = "ep-section-icon";
		iconBox.appendChild(createSvg(group.icon));

		const titleWrap = document.createElement("span");
		titleWrap.className = "ep-section-title-wrap";

		const titleRow = document.createElement("span");
		titleRow.className = "ep-section-title-row";

		const titleEl = document.createElement("span");
		titleEl.className = "ep-section-title";
		titleEl.textContent = group.title;
		titleRow.appendChild(titleEl);

		const kickerEl = document.createElement("span");
		kickerEl.className = "ep-section-kicker";
		kickerEl.textContent = group.kicker;
		titleRow.appendChild(kickerEl);

		const previewEl = document.createElement("span");
		previewEl.className = "ep-section-preview";
		previewEl.textContent = getGroupPreview(group);

		titleWrap.appendChild(titleRow);
		titleWrap.appendChild(previewEl);

		const meta = document.createElement("span");
		meta.className = "ep-section-meta";

		const badge = document.createElement("span");
		badge.className = "ep-section-badge";
		badge.setAttribute("data-ep-badge", "true");
		const rep = getGroupRepeaterCount(group);
		const base = countLabel(group.els.length, "campo", "campos");
		badge.textContent = rep > 0 ? base + " · " + rep + " ít." : base;
		meta.appendChild(badge);

		const chevron = document.createElement("span");
		chevron.className = "ep-section-chevron";
		chevron.appendChild(createSvg("chevron"));
		meta.appendChild(chevron);

		btn.appendChild(iconBox);
		btn.appendChild(titleWrap);
		btn.appendChild(meta);

		btn.addEventListener("click", () => {
			const current = collapsedState.get(group.id) ?? true;
			setGroupCollapsed(group.id, !current);
		});

		return btn;
	}

	function buildToolbar(groups) {
		const bar = document.createElement("div");
		bar.className = "ep-toolbar";
		bar.setAttribute("data-ep-ui", "toolbar");
		bar.setAttribute("role", "region");
		bar.setAttribute("aria-label", "Secciones de la página");

		const top = document.createElement("div");
		top.className = "ep-toolbar-top";

		const meta = document.createElement("div");
		meta.className = "ep-toolbar-meta";

		const label = document.createElement("span");
		label.textContent = "Secciones";
		meta.appendChild(label);

		const openBadge = document.createElement("span");
		openBadge.className = "ep-toolbar-count";
		openBadge.setAttribute("data-ep-open-count", "true");
		const openCount = groups.filter((g) => !(collapsedState.get(g.id) ?? true)).length;
		openBadge.textContent = openCount + " / " + groups.length + " abiertas";
		meta.appendChild(openBadge);

		const actions = document.createElement("div");
		actions.className = "ep-toolbar-actions";

		const expandBtn = document.createElement("button");
		expandBtn.type = "button";
		expandBtn.className = "ep-toolbar-btn";
		expandBtn.appendChild(createSvg("expand"));
		const expText = document.createElement("span");
		expText.textContent = "Expandir todo";
		expandBtn.appendChild(expText);
		expandBtn.addEventListener("click", () => setAllCollapsed(false));

		const collapseBtn = document.createElement("button");
		collapseBtn.type = "button";
		collapseBtn.className = "ep-toolbar-btn";
		collapseBtn.appendChild(createSvg("collapse"));
		const colText = document.createElement("span");
		colText.textContent = "Colapsar todo";
		collapseBtn.appendChild(colText);
		collapseBtn.addEventListener("click", () => setAllCollapsed(true));

		actions.appendChild(expandBtn);
		actions.appendChild(collapseBtn);

		top.appendChild(meta);
		top.appendChild(actions);

		const list = document.createElement("div");
		list.className = "ep-toc-list";
		for (const g of groups) {
			const chip = document.createElement("button");
			chip.type = "button";
			chip.className = "ep-toc-chip";
			chip.setAttribute("data-ep-section", g.sectionKey);
			if (typeof g.palette === "number") {
				chip.setAttribute("data-ep-palette", String(g.palette));
			}
			chip.setAttribute("data-ep-target", g.id);
			chip.setAttribute("data-ep-open", (collapsedState.get(g.id) ?? true) ? "false" : "true");
			chip.setAttribute("data-ep-active", "false");

			const dot = document.createElement("span");
			dot.className = "ep-toc-dot";
			chip.appendChild(dot);

			const txt = document.createElement("span");
			txt.textContent = g.title;
			chip.appendChild(txt);

			const cnt = document.createElement("span");
			cnt.className = "ep-toc-chip-count";
			cnt.textContent = String(g.els.length);
			chip.appendChild(cnt);

			chip.addEventListener("click", () => jumpToGroup(g.id));
			list.appendChild(chip);
		}

		bar.appendChild(top);
		bar.appendChild(list);
		return bar;
	}

	function attachFormListeners(fieldsRoot) {
		if (activeListenersRoot === fieldsRoot) return;
		activeListenersRoot = fieldsRoot;

		fieldsRoot.addEventListener("focusin", (e) => {
			const field = e.target instanceof Element ? e.target.closest("[data-editorial-field][data-ep-group]") : null;
			focusedGroupId = field ? field.getAttribute("data-ep-group") : null;
			if (focusedGroupId && (collapsedState.get(focusedGroupId) ?? true)) {
				// Keep header button focus without auto-opening unless focus moved inside an input
				if (e.target instanceof Element && !e.target.closest(".ep-section-header")) {
					setGroupCollapsed(focusedGroupId, false);
				}
			}
			updateActiveVisuals();
		});

		fieldsRoot.addEventListener("focusout", () => {
			setTimeout(() => {
				const active = document.activeElement;
				const field = active instanceof Element && fieldsRoot.contains(active)
					? active.closest("[data-editorial-field][data-ep-group]")
					: null;
				focusedGroupId = field ? field.getAttribute("data-ep-group") : null;
				updateActiveVisuals();
			}, 0);
		});

		fieldsRoot.addEventListener("pointerover", (e) => {
			const field = e.target instanceof Element ? e.target.closest("[data-editorial-field][data-ep-group]") : null;
			const next = field ? field.getAttribute("data-ep-group") : null;
			if (next !== hoveredGroupId) {
				hoveredGroupId = next;
				updateActiveVisuals();
			}
		});

		fieldsRoot.addEventListener("pointerleave", () => {
			if (hoveredGroupId !== null) {
				hoveredGroupId = null;
				updateActiveVisuals();
			}
		});

		fieldsRoot.addEventListener("input", () => {
			if (previewTimer) clearTimeout(previewTimer);
			previewTimer = setTimeout(refreshPreviews, 200);
		});

		const form = fieldsRoot.closest("form");
		if (form && !form.hasAttribute("data-ep-invalid-bound")) {
			form.setAttribute("data-ep-invalid-bound", "true");
			form.addEventListener(
				"invalid",
				(e) => {
					const field = e.target instanceof Element ? e.target.closest("[data-editorial-field][data-ep-group]") : null;
					const gid = field?.getAttribute("data-ep-group");
					if (gid && (collapsedState.get(gid) ?? true)) {
						setGroupCollapsed(gid, false);
					}
				},
				true,
			);
		}
	}

	function cleanup() {
		document.querySelectorAll(".emdash-editor-page[data-ep-active], .emdash-editor-page[data-ep-sig]").forEach((p) => {
			p.removeAttribute("data-ep-active");
			p.removeAttribute("data-ep-sig");
		});
		document.querySelectorAll("[data-ep-ui]").forEach((el) => el.remove());
		document.querySelectorAll("[data-ep-fields-root]").forEach((el) => {
			el.removeAttribute("data-ep-fields-root");
		});
		document.querySelectorAll("[data-editorial-field][data-ep-section]").forEach((el) => {
			el.removeAttribute("data-ep-section");
			el.removeAttribute("data-ep-group");
			el.removeAttribute("data-ep-pos");
			el.removeAttribute("data-ep-first");
			el.removeAttribute("data-ep-palette");
			el.removeAttribute("data-ep-collapsed");
			el.removeAttribute("data-ep-hovered");
			el.removeAttribute("data-ep-focused");
			el.removeAttribute("data-ep-pulse");
		});
		groupsCache = [];
		activeListenersRoot = null;
		activeGroupId = null;
		focusedGroupId = null;
		hoveredGroupId = null;
	}

	function sync() {
		syncScheduled = false;

		if (!isPagesEditorRoute()) {
			if (activeRouteKey) {
				activeRouteKey = "";
				collapsedState.clear();
				cleanup();
			}
			return;
		}

		const routeKey = window.location.pathname;
		if (routeKey !== activeRouteKey) {
			activeRouteKey = routeKey;
			collapsedState.clear();
			fallbackColorMap = new Map();
			activeGroupId = null;
			focusedGroupId = null;
			hoveredGroupId = null;
			const params = new URLSearchParams(window.location.search);
			pendingAutoField = params.get("field") || null;
		}

		const page = document.querySelector(".emdash-editor-page");
		if (!page) return;

		const fieldEls = Array.from(page.querySelectorAll("[data-editorial-field]"));
		if (fieldEls.length === 0) return;

		const fieldsRoot = fieldEls[0].parentElement;
		if (!fieldsRoot) return;

		// Build contiguous groups
		const groups = [];
		for (const el of fieldEls) {
			const slug = el.getAttribute("data-editorial-field") || "";
			const info = classifyField(slug, el);
			const prev = groups[groups.length - 1];
			if (prev && prev.sectionKey === info.sectionKey) {
				prev.els.push(el);
			} else {
				const idx = groups.length;
				groups.push({
					id: info.sectionKey + "-" + idx,
					sectionKey: info.sectionKey,
					title: info.title,
					kicker: info.kicker,
					icon: info.icon,
					palette: info.palette,
					previewFields: info.previewFields,
					els: [el],
				});
			}
		}

		const signature = groups.map((g) => g.id + ":" + g.els.map((e) => e.getAttribute("data-editorial-field")).join(",")).join("|");
		const prevSig = page.getAttribute("data-ep-sig");
		const hasToolbar = Boolean(page.querySelector(":scope > .ep-toolbar"));

		page.setAttribute("data-ep-active", "true");
		fieldsRoot.setAttribute("data-ep-fields-root", "true");

		if (signature !== prevSig || !hasToolbar) {
			page.setAttribute("data-ep-sig", signature);
			groupsCache = groups;

			// Remove stale headers before rebuilding
			page.querySelectorAll('[data-ep-ui="header"]').forEach((el) => el.remove());

			groups.forEach((g, gi) => {
				// Default ALL sections to collapsed when first seen on this page open
				if (!collapsedState.has(g.id)) {
					collapsedState.set(g.id, true);
				}
				const isCollapsed = collapsedState.get(g.id);

				g.els.forEach((el, i) => {
					const pos = g.els.length === 1 ? "single" : i === 0 ? "start" : i === g.els.length - 1 ? "end" : "middle";
					el.setAttribute("data-ep-section", g.sectionKey);
					el.setAttribute("data-ep-group", g.id);
					el.setAttribute("data-ep-pos", pos);
					if (gi === 0 && i === 0) el.setAttribute("data-ep-first", "true");
					else el.removeAttribute("data-ep-first");
					if (typeof g.palette === "number") el.setAttribute("data-ep-palette", String(g.palette));
					else el.removeAttribute("data-ep-palette");
					el.setAttribute("data-ep-collapsed", isCollapsed ? "true" : "false");
				});

				// Append header button inside first field (visually placed on top via flexbox order: -10)
				const firstEl = g.els[0];
				if (firstEl) {
					firstEl.appendChild(buildHeaderButton(g));
				}
			});

			// Rebuild toolbar (placed visually on top via flexbox order: -10)
			page.querySelectorAll('[data-ep-ui="toolbar"]').forEach((el) => el.remove());
			page.appendChild(buildToolbar(groups));

			attachFormListeners(fieldsRoot);
			updateActiveVisuals();

			// Handle deep-link ?field=<slug> auto-expansion once
			if (pendingAutoField) {
				const rootSlug = pendingAutoField.split(".")[0];
				const targetGroup = groups.find((g) => g.els.some((el) => el.getAttribute("data-editorial-field") === rootSlug));
				if (targetGroup) {
					pendingAutoField = null;
					jumpToGroup(targetGroup.id);
				}
			}
		} else {
			// Still keep live preview / repeater item counts fresh when React updates DOM
			refreshPreviews();
		}
	}

	// Observe DOM changes from EmDash Admin SPA (ignoring our own UI elements)
	let isSyncing = false;
	const wrappedSync = () => {
		if (isSyncing) return;
		isSyncing = true;
		try {
			sync();
		} finally {
			isSyncing = false;
		}
	};

	const observer = new MutationObserver((records) => {
		if (isSyncing) return;
		const relevant = records.some((r) => {
			if (r.target instanceof Element && r.target.closest("[data-ep-ui]")) return false;
			for (const n of r.addedNodes) {
				if (n instanceof Element && !n.hasAttribute("data-ep-ui") && !n.closest("[data-ep-ui]")) {
					return true;
				}
			}
			for (const n of r.removedNodes) {
				if (n instanceof Element && !n.hasAttribute("data-ep-ui")) {
					return true;
				}
			}
			return false;
		});
		if (relevant) scheduleSync();
	});

	function scheduleSync() {
		if (syncScheduled) return;
		syncScheduled = true;
		requestAnimationFrame(wrappedSync);
	}

	// Hook SPA history navigation so route switches sync/clean up immediately
	for (const method of ["pushState", "replaceState"]) {
		const orig = history[method];
		if (typeof orig === "function") {
			history[method] = function () {
				const res = orig.apply(this, arguments);
				scheduleSync();
				return res;
			};
		}
	}
	window.addEventListener("popstate", scheduleSync);

	const start = () => {
		observer.observe(document.body, { childList: true, subtree: true });
		scheduleSync();
	};
	if (document.body) start();
	else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
`;

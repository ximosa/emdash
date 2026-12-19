# EmDash Blog Template (Cloudflare)

A clean, minimal blog built with [EmDash](https://github.com/emdash-cms/emdash) and deployed on Cloudflare Workers with D1 and R2.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/emdash-cms/templates/tree/main/blog-cloudflare)

![Blog template homepage](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/blog/latest/homepage-light-desktop.jpg)

## What's Included

- Featured post hero on the homepage
- Post archive with reading time estimates
- Category and tag archives
- Full-text search
- RSS feed
- SEO metadata and JSON-LD
- Dark/light mode
- Contact form with Resend email delivery
- Webhook notifier

## Pages

| Page | Route |
|---|---|
| Homepage | `/` |
| All posts | `/posts` |
| Single post | `/posts/:slug` |
| Category archive | `/category/:slug` |
| Tag archive | `/tag/:slug` |
| Search | `/search` |
| Static pages | `/pages/:slug` |
| 404 | fallback |

## Screenshots

| | Desktop | Mobile |
|---|---|---|
| Light | ![homepage light desktop](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/blog/latest/homepage-light-desktop.jpg) | ![homepage light mobile](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/blog/latest/homepage-light-mobile.jpg) |
| Dark | ![homepage dark desktop](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/blog/latest/homepage-dark-desktop.jpg) | ![homepage dark mobile](https://raw.githubusercontent.com/emdash-cms/emdash/main/assets/templates/blog/latest/homepage-dark-mobile.jpg) |

## Infrastructure

- **Runtime:** Cloudflare Workers
- **Database:** D1
- **Storage:** R2
- **Framework:** Astro with `@astrojs/cloudflare`

## Local Development

```bash
pnpm install
pnpm bootstrap
pnpm dev
```

## Contact Form Email

Contact submissions are handled by `POST /api/contacto` (`src/pages/api/contacto.ts`), a JSON endpoint that validates `nombre`, `email` and `mensaje` and sends the message through the Resend HTTP API (`https://api.resend.com/emails`) using native `fetch` — no Resend SDK and no SMTP sockets. The visitor's address is used as `reply_to`; the sender (`from`) must belong to a domain verified in Resend (SPF/DKIM records).

EmDash's own system email (magic links, invites, password recovery, comment notifications) is a separate path: it goes through the email pipeline provider selected in **Settings → Email** (built-in SMTP `emdash-builtin-smtp`, or an email provider plugin). EmDash 1.8.0 has no built-in Resend provider; the contact endpoint above does not go through Settings → Email.

To deliver real email from the contact endpoint:

1. Verify a sending domain in Resend and replace the `tudominio.com` placeholder at the top of `src/pages/api/contacto.ts` (or set the `CONTACT_FROM` Worker var, e.g. `Web <noreply@webgae.com>`). Optionally set `CONTACT_TO` to override the destination inbox (default: `info@webgae.com`).
2. Create the API key secret (never commit it):
   ```bash
   npx wrangler secret put RESEND_API_KEY
   ```
   For local development, put `RESEND_API_KEY` (and optionally `CONTACT_FROM` / `CONTACT_TO`) in the ignored `.dev.vars` file instead.
3. Deploy with `pnpm deploy`, then test:
   ```bash
   curl -X POST https://my-emdash-site.ximosa.workers.dev/api/contacto \
     -H "Content-Type: application/json" \
     -d '{"nombre":"Prueba","email":"visitor@example.com","mensaje":"Hola"}'
   ```
   Expect `{"ok":true}` (400 for validation errors, 500 if the secret/upstream fails).

Do not commit `.dev.vars` or paste the API key into source files.

## Deploying

```bash
pnpm deploy
```

Or click the deploy button above to set up the project in your Cloudflare account.

## See Also

- [Node.js variant](../blog) -- same template using SQLite and local file storage
- [All templates](../)
- [EmDash documentation](https://github.com/emdash-cms/emdash/tree/main/docs)

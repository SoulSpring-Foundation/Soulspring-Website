# SoulSpring — Cloudflare Workers edition

This is a port of the supplied SoulSpring WordPress starter to Cloudflare Workers Static Assets and a JavaScript Worker. The original page copy, responsive theme, seven public pages, navigation and empty-state messages are retained. No campaigns, stories, impact statistics or donation transactions are invented. The legacy WordPress source is preserved in the original migration archive, not in this deployable repository.

## Cloudflare Workers Builds

This private repository is `SoulSpring-Foundation/Soulspring-Website`. Connect this repository to the OpenRockets Foundation A3 Cloudflare account using the Cloudflare GitHub app, with access limited to this repository.

In Workers & Pages → Create application → Workers → Import a Git repository, select the repo and enter:

| Setting | Value |
|---|---|
| Worker name | `soulspring-website` (must match `wrangler.jsonc`) |
| Production branch | `main` |
| Root directory | `/` (repo root) |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Preview deploy command (optional) | `npx wrangler versions upload` |
| Framework | None / custom |
| Build output | `dist` (set in Wrangler; no separate Workers output field needed) |

Node.js 22 is recommended; set `NODE_VERSION=22` as a build variable if needed. No PHP, WordPress, Docker, MySQL or database binding is required. The build has no npm package dependencies. Wrangler is fetched by `npx` for deployment. If you already imported the original WordPress repo, connect the corrected repo to a separate Worker instead of deploying the PHP files.

Local verification: `npm test` (four automated test cases). Local preview: `npm run dev`. CLI deployment: `npm run deploy` (requires authorized Cloudflare login). No API token needs to be added to the website repository for Cloudflare's native Git integration.

## Configure the contact and volunteer forms

The public site works without email configuration. Forms are intentionally disabled until the required settings exist. Do not enable them until the organization's approved privacy notice, data handling/retention arrangements, and recipient have been agreed. Never solicit sensitive medical information, financial information or passwords.

1. Verify `openrockets.com` in Resend and create an authorized sending-only API key for that domain.
2. Set the existing Worker runtime secret `RESEND_API_KEY`; retain both Turnstile keys.
3. Forms send only to `wazihatanzim14@gmail.com` from `SoulSpring <zeroprofit@openrockets.com>`. The old Cloudflare email binding and CONTACT variables are unused. No automatic retries or provider fallback.
4. After deployment, test the public forms with synthetic information and confirm actual inbox delivery.

The Worker performs server-side Turnstile validation, hostname and action checking, same-origin checking, bounded request reading and validation. No submission database or sensitive data logging is included. It sends submitted data to the approved administrator by email. Delivery acceptance is not a guarantee of inbox delivery. Configure abuse limits and review privacy before enabling public forms.

Docs:
- https://developers.cloudflare.com/workers/static-assets/get-started/
- https://developers.cloudflare.com/workers/ci-cd/builds/configuration/
- https://resend.com/docs/api-reference/emails/send-email
- https://developers.cloudflare.com/turnstile/get-started/server-side-validation/

## Update campaigns and stories

The original WordPress admin dashboard is not carried over. Maintain public content using `content/campaigns.json` and `content/stories.json`, initially empty. A content record has `slug`, `title`, optional `date`, `summary` and `paragraphs` (array of strings). Only add actual approved public content. Example format (not a real event):

```json
[{"slug":"example","title":"Example title","date":"YYYY-MM-DD","summary":"Approved summary","paragraphs":["Approved text."]}]
```

A Git push regenerates listing/detail pages. Modify original page text in `templates/` and style in `assets/style.css`. External Unsplash photo references were retained from the original starter; review their suitability and licensing before going live. Use approved photos. No live donation checkout is enabled.

## Custom domain

Once deployment is successful, add the organization's approved hostname under the Worker → Settings → Domains & Routes → Add → Custom Domain. If the domain is already attached to an existing site, do not remove or replace that site until the migration is approved and tested. Confirm DNS, HTTPS, all pages, mobile rendering, and forms before announcing the site.

## Verification limits

The seven-page build and automated Worker tests passed using mocked email and Turnstile. Real Cloudflare deployment, actual sending, external image availability and real-browser layout still need validation. Local browser navigation was blocked by the execution environment. The Workers source is committed to this repository. A live Cloudflare deployment has not been verified.

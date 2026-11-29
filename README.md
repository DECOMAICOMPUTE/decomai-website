# DECOM AI website

The website for DECOM AI (decomai.in): dedicated GPU infrastructure in India. Marketing pages, GPU pricing, a page for each GPU, a GPU memory calculator, a contact form, and customer accounts (built, switched off until launch).

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 and Three.js.

## Run it locally

Needs Node.js 22.13 or newer.

```bash
npm ci
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm start
```

Checks:

```bash
npm run typecheck
npm run lint
npm test           # page smoke test; needs Google Chrome and a running server:
                   # BASE_URL=http://localhost:3000 npm test
```

## Hosting

Made for **Vercel**: import the repository, keep the detected Next.js settings, deploy. Any host that runs `npm run build` and `npm start` on Node 22.13+ also works. A static host (GitHub Pages and similar) does not: the contact form, account pages and generated images need a server.

**With no environment variables the site works as a marketing site:** every page, pricing, the calculator. Accounts and the blog stay hidden (their pages return 404), and the contact form shows that it is not accepting messages yet. Turn features on with the variables below.

## Environment variables

Set them in the host's settings (Vercel: Project → Settings → Environment Variables). Never commit them; `.env*` files are ignored by git.

### Contact form

| Variable | What it does |
|---|---|
| `CONTACT_WEBHOOK_URL` | Where enquiries go. Each submission is sent as a JSON `POST`: `{ name, email, company, requirements }`. Use any endpoint that accepts JSON, such as a Slack, Zapier, Make or Google Apps Script webhook. Until it is set, the form accepts nothing, so no enquiry is ever lost. |

### Accounts (sign up, log in, customer and admin pages)

Off unless `BETTER_AUTH_SECRET` is set. On Vercel they also need `DATABASE_URL`. **Keep them off on the live site until Privacy Policy and Terms pages exist, a Postgres database is set up and email sending works.**

| Variable | Needed | What it does |
|---|---|---|
| `BETTER_AUTH_SECRET` | Yes | Random 32+ bytes (`openssl rand -base64 32`). Turns accounts on. Different for each environment. |
| `BETTER_AUTH_URL` | Yes | The site's address, e.g. `https://decomai.in`. Used in email links. |
| `DATABASE_URL` | Production | Postgres connection string (a region in India, e.g. Mumbai). Tables are created on first use. Without it, a local SQLite file in `.data/` is used (not on Vercel). |
| `RESEND_API_KEY`, `MAIL_FROM` | Production | Sends account emails through Resend, e.g. `MAIL_FROM="DECOM AI <accounts@decomai.in>"` once the domain is verified there. |
| `ADMIN_EMAILS` | Yes | Comma-separated. These addresses become admins when they sign up and can open `/admin`. |
| `TEAM_EMAIL` | Optional | Receives an email for every new sign-up. |
| `ACCOUNT_APPROVAL` | Optional | `required` makes new accounts wait for an admin's approval on `/admin`. Off when unset. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional | Shows "Sign up with Google". Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google`. |
| `AUTH_TRUSTED_ORIGINS` | Optional | Extra origins allowed to call the account API, comma-separated. |
| `AUTH_EMAIL_PREVIEW` | Testing only | `1` shows email links on screen instead of sending them. **Never on the live site**: anyone could confirm an address they do not own. Ignored on Vercel production. |

### Blog

| Variable | What it does |
|---|---|
| `NEXT_PUBLIC_BLOG_DRAFTS` | `1` shows draft posts (marked `noindex`) for review. A post goes live once its `draft` is set to `false` in `data/blog.ts`. |

## Where things are

| Path | What it holds |
|---|---|
| `app/` | Pages and routes: home, platform, workloads, pricing, `gpus/[id]`, calculator, contact, blog, account pages, `api/` |
| `components/` | Layout, page sections, visuals, account forms |
| `data/` | Site content: navigation and copy (`content.ts`), GPU prices (`pricing.ts`), blog posts (`blog.ts`) |
| `content/blog/` | Blog post text in Markdown |
| `lib/` | Sizing maths, accounts and email, SEO helpers |
| `public/`, `assets/` | Static files and images |
| `tests/` | Browser tests: `smoke.mjs` (pages) and `accounts.mjs` (full account flow) |

GPU prices and the GPU list live in `data/pricing.ts`; the pricing page, GPU pages, menus, sitemap and structured data all read from there.

## Security

Content-Security-Policy and other security headers are set in `next.config.ts`. Passwords are hashed (scrypt), sessions are httpOnly cookies, and log-in, sign-up and reset requests are rate-limited. `/account`, `/admin` and `/api/` are excluded from search engines.

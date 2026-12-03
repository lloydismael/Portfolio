# Repository Guide — Lloyd Ismael Portfolio

> This guide is included in the Repomix pack (the `<instruction>` section). Read it
> first; it explains what the project is, how the pieces fit together, and where to
> make changes. Every file in this pack is real source from the repository unless
> explicitly marked generated.

## 1. What this project is

A personal/professional **portfolio website for Lloyd Christian M. Ismael**, an Azure
Cloud & DevOps engineer and Microsoft CSP partner based in Makati City, Philippines.

It is deliberately **not** a JavaScript framework app. It is a small, dependency-light
**Python static-site generator**:

- `data.py` is the single source of truth for all content (profile, skills, projects,
  certifications, education, consulting plans, process, FAQ, site/SEO settings).
- `templates/index.html.j2` is a Jinja2 template for the entire one-page site.
- `build.py` renders the template and writes a deployable static site into `public/`.
- `static/` holds the source CSS, JS, icons and web manifest.
- `api/` holds a Python Azure Functions HTTP trigger used by the contact form.
- Azure Static Web Apps (SWA) serves `public/` and mounts `api/` at `/api/*`.
- GitHub Actions builds and deploys the site on every push/PR to `main`.

Canonical production URL: **https://lloydismael.com**

## 2. Technology stack

| Layer | Technology | Notes |
|---|---|---|
| Build | Python 3.12, Jinja2 | `requirements.txt`: `jinja2>=3.1`, `pillow>=10.0` |
| Content | Plain Python dicts/lists | `data.py` |
| Markup | Jinja2 HTML template | `templates/index.html.j2` |
| Styling | Hand-written CSS | `static/css/styles.css` (no Tailwind/Sass) |
| Behaviour | Vanilla ES5/ES6 JavaScript | `static/js/main.js` (no bundler) |
| API | Python Azure Functions v4 model | `api/contact/__init__.py` |
| Hosting | Azure Static Web Apps | `staticwebapp.config.json` |
| CI/CD | GitHub Actions + SWA deploy action | `.github/workflows/azure-static-web-apps-*.yml` |
| Social/SEO | Open Graph, Twitter cards, JSON-LD `@graph`, sitemap, robots | generated/templated |

There is **no Node build step** and no test suite in this repository.

## 3. Architecture and request flow

### 3.1 Build-time flow

```
data.py ───────────────┐
                       │  imported by build.py
templates/index.html.j2│  rendered with Jinja2 (autoescape on)
                       ▼
                    build.py ──► public/index.html
static/css/* ────────────────► public/css/*
static/js/* ─────────────────► public/js/*
static/img/* ────────────────► public/img/*
static/site.webmanifest ─────► public/site.webmanifest
staticwebapp.config.json ────► public/staticwebapp.config.json
(script) ────────────────────► public/robots.txt, public/sitemap.xml
(optional Pillow) ───────────► static/img/og-image.png (only if missing)
```

`build.py` **deletes and recreates `public/` on every run**, then copies the static
assets. `public/` is generated output and is listed in `.gitignore`. Never edit
`public/` by hand; edit `static/`, `templates/`, `data.py`, or the root configs.

### 3.2 Runtime flow in production

```
Browser
  ├─ GET /                     → SWA serves public/index.html
  ├─ GET /css|/js|/img/*       → SWA static assets (immutable cache headers)
  ├─ GET /robots.txt, /sitemap.xml, /site.webmanifest
  ├─ external images/scripts   → Devicon CDN, unavatar.io, GitHub, mShots,
  │                              microlink.io, ghchart, github-readme-stats,
  │                              Google Fonts / Tag Manager
  └─ POST /api/contact         → Python Function api/contact/__init__.py
                                  ├─ validates JSON (name, email, message)
                                  ├─ logs the message
                                  └─ optionally sends email via Azure Communication Services
```

The front end gracefully degrades when the API is unavailable: the contact form falls
back to a `mailto:` link, project previews fall back from mShots to microlink to a
styled placeholder, remote icons fall back to bundled SVGs, and GitHub widgets simply
hide/show broken-image handling.

## 4. Repository map (hand-written source)

```
Portfolio/
├─ README.md                     Human-facing setup/deploy/SEO instructions
├─ build.py                      Static-site generator + dev server
├─ data.py                       ALL site content and icon mappings
├─ _make_favicon.py              One-off Pillow script: avatar → favicon PNG/ICO set
├─ requirements.txt              Build dependencies (Jinja2, Pillow)
├─ staticwebapp.config.json      SWA routing, caching, security headers, MIME types
├─ .gitignore                    Ignores __pycache__, .venv, public/, local.settings.json
├─ templates/
│  └─ index.html.j2              Entire page markup, Jinja2 loops and conditionals
├─ static/
│  ├─ css/styles.css             Complete design system + responsive styles
│  ├─ js/main.js                 Theme, glass pointer effects, previews, nav, form, analytics
│  ├─ site.webmanifest           PWA manifest (names, colors, icons)
│  └─ img/                       Bundled SVG icons + PNG avatars/favicons/OG image
├─ public/                       GENERATED by build.py; gitignored; not in this pack
├─ api/
│  ├─ host.json                  Functions host config (extension bundle v4)
│  ├─ requirements.txt           azure-functions (azure-communication-email commented out)
│  ├─ local.settings.json        Local-only, gitignored, encrypted → excluded from pack
│  └─ contact/
│     ├─ __init__.py             HTTP trigger: validation, logging, optional ACS email
│     └─ function.json           Binding: POST route "contact", anonymous auth
└─ .github/
   ├─ workflows/azure-static-web-apps-calm-river-0bd571400.yml   Build + SWA deploy
   └─ prompts/**                 Unrelated AI design-skill assets (excluded from pack)
```

### 4.1 File responsibilities in one line each

| File | Responsibility |
|---|---|
| `build.py` | Jinja env/global helpers, JSON-LD, robots/sitemap writers, OG-image generator, `build()`, `serve()` |
| `data.py` | `ICONS`, `ICON_FALLBACK`, `INVERT`, `CONTACT`, `AVATAR`, `PROFILE`, `SKILLS`, `PROJECTS`, `CERTIFICATIONS`, `EDUCATION`, `CONSULTING`, `HOW_I_WORK`, `FAQ`, `SITE` |
| `templates/index.html.j2` | Head/SEO tags, nav, hero, about, skills, projects, GitHub, credentials, process, consulting, FAQ, contact, footer, floating chat |
| `static/css/styles.css` | CSS custom-property design tokens (light/dark), glassmorphism, layout, responsive, motion |
| `static/js/main.js` | IIFE with theme, GitHub theme sync, preview polling, pointer glass, menus, analytics, smooth scroll, reveal, contact submit |
| `api/contact/__init__.py` | `main(req)`, `deliver()`, `_json()`; validation and optional ACS delivery |
| `staticwebapp.config.json` | SPA fallback, cache rules, global security headers, MIME types, 404 rewrite |
| `.github/workflows/...yml` | Build with Python 3.12, deploy `public/` + `api/`, close PR environments |

## 5. Content model (`data.py`)

Everything the page displays comes from module-level objects. Edit these, not the HTML.

### 5.1 Icon system

- `ICONS: dict[str, str]` maps logical keys (`azure`, `foundry`, `ms_az305`, `tesda`, …)
  to either a Devicon CDN URL (`https://cdn.jsdelivr.net/gh/devicons/devicon/icons/...`)
  or a bundled relative path (`img/azurefunctions.svg`). Some entries use Google's
  favicon service (`tesda`, `ama`).
- `icon_url(key)` in `build.py` resolves a key, defaulting to `img/graduation.svg`.
- `ICON_FALLBACK` maps fragile remote keys (`tesda`, `ama`) to local alternatives.
- `INVERT` is a set of icon keys that are near-black and must be inverted in dark mode
  (`github`, `django`, `jenkins`, `githubcopilot`). The template emits `data-invert="true"`.

### 5.2 Content objects

| Object | Shape / purpose |
|---|---|
| `CONTACT` | `email`, `phone_e164`, `phone_display`, `location`, `github`, `github_url`, `linkedin_url`, `website`. The phone drives `sms:` links; the github handle drives live GitHub widgets. |
| `AVATAR` | `linkedin_username`, `primary` (unavatar proxy), `fallback` (GitHub PNG). Hero `<img>` uses `onerror` chain. |
| `PROFILE` | `name`, `initials`, `role`, `hero_title`, `tagline`, `short_bio`, `who_i_help`, `stats` (list of `{value,label}`). |
| `SKILLS` | List of groups `{group, items:[{name, icon}]}`. Three groups. |
| `PROJECTS` | List of 6 projects: `name`, `subtitle`, `description`, `outcome`, `url`, `tags`, `icon`, `favicon`, `accent`. |
| `CERTIFICATIONS` | 13 items: `name`, `issuer`, `badge`, `icon`. |
| `EDUCATION` | `school`, `detail`, `icon`. |
| `CONSULTING` | 3 tiers: `name`, `price` (actually a label), `best_for`, `features`, `featured`. |
| `HOW_I_WORK` | 4 steps: `step`, `title`, `text`. |
| `FAQ` | 5 `{q, a}` pairs; also feeds FAQPage JSON-LD. |
| `SITE` | `title`, `description`, `canonical`, `og_image`, `og_image_alt`, `locale`, `site_name`, `ga4_id`, `gsc_verification`, `theme_color_light`, `theme_color_dark`. |

### 5.3 SEO / analytics behaviour

- GA4 script is rendered **only** if `SITE["ga4_id"]` is set and does **not** end with
  `XXXXXXXXXX` (placeholder guard).
- Search Console meta tag is rendered only if `SITE["gsc_verification"]` is non-empty.
- `json_ld()` in `build.py` emits one schema.org `@graph` containing `WebSite`,
  `Person`, `ProfessionalService` and `FAQPage`, linked by `@id`.
- `robots.txt` and `sitemap.xml` are **generated**, not static files; `build.py` writes
  them using `SITE["canonical"]` and today's date.

## 6. Template rendering contract

`build.py` creates a Jinja2 `Environment` with `FileSystemLoader("templates")` and
`select_autoescape(["html", "xml"])`, registers helpers as globals, and renders
`index.html.j2` with these keyword arguments:

```
site, profile, contact, skills, projects, certifications, education,
consulting, how_i_work, faq, avatar, invert, json_ld, year
```

Jinja globals available inside the template:

| Global | Signature | Behaviour |
|---|---|---|
| `icon_url` | `(key) -> str` | Devicon/local icon URL, default `img/graduation.svg` |
| `icon_fallback` | `(key) -> str` | fallback icon URL for fragile icons |
| `favicon_url` | `(url, sz=64) -> str` | Google favicon service for external sites |
| `favicon_fallback` | `(url) -> str` | DuckDuckGo favicon service |
| `shot_url` | `(url, w=1280, h=860) -> str` | WordPress mShots screenshot URL |
| `shot_fallback` | `(url, w=1280, h=860) -> str` | microlink screenshot URL |

Template structure (IDs used by CSS/JS):

- `<head>`: SEO/meta/OG/Twitter, favicons, manifest, Google Fonts (Inter), inline
  pre-paint theme script (avoids flash), optional GA4, JSON-LD block.
- `nav.nav` with `#navToggle`, `#themeToggle`, `#primaryLinks` mobile menu.
- Sections: `#about`, `#skills`, `#projects`, `#github`, `#credentials`,
  `#how-i-work`, `#consulting`, `#faq`, `#contact`; hero at `#top`.
- `body[data-gh][data-email]` exposes the GitHub handle and contact email to JS.
- `#fabWrap` / `#fabBtn` / `#fabMenu` floating contact menu.
- `#contactForm` with `#name`, `#email`, `#message`, `#formStatus`.
- Asset URLs are cache-busted with hard-coded query strings in the template:
  `css/styles.css?v=20260821ambient2` and `js/main.js?v=20260821lightglass`.
  **Bump these strings when CSS/JS changes**, otherwise returning visitors may get
  stale files despite the one-year immutable cache headers.

## 7. JavaScript behaviour (`static/js/main.js`)

Single IIFE, strict mode. Key modules:

1. **Theme** — reads `localStorage["theme"]`; `setTheme(mode)` sets `data-theme` on
   `<html>`, persists, swaps moon/sun icon, updates `aria-pressed`/`aria-label`, and
   calls `syncGitHubTheme`.
2. **GitHub theme sync** — rewrites `#ghStats`, `#ghLangs`, `#ghChart` `src` URLs with
   light/dark color parameters (`github-readme-stats`, `ghchart.rshah.org`).
3. **Live project previews** — `initPreviews()` listens for `load`/`error` on
   `.preview-img`. mShots serves a small placeholder while generating; the code treats
   a natural size > 600×400 as ready, otherwise retries up to 10 times with increasing
   delay, then switches to the `data-fallback` (microlink) URL, then adds `.noshot`.
4. **Liquid glass pointer effect** — on fine pointers, writes `--glass-x` / `--glass-y`
   CSS custom properties and toggles `.glass-active` on the nearest `.glass` element,
   throttled with `requestAnimationFrame`.
5. **Menus** — accessible expand/collapse for mobile nav and floating contact menu;
   keeps `aria-expanded`, `hidden`, focus restore, Escape handling, and closes on
   outside click / resize above 960px.
6. **Analytics** — `track()` no-ops unless `window.gtag` exists; fires
   `select_content` for `[data-cta]`, `click` for project links, `generate_lead` and
   `form_submit` on contact success.
7. **Smooth scroll + active nav** — intercepts same-page anchors, respects
   `prefers-reduced-motion`, uses `IntersectionObserver` to set `aria-current`.
8. **Reveal on scroll** — observes `.reveal`, adds `.in`, staggers via
   `--reveal-delay`; if IO is unavailable or motion is reduced, reveals immediately.
9. **Contact form** — `POST /api/contact` with JSON `{name,email,message}`; on success
   shows confirmation and resets; on failure builds a `mailto:` fallback using
   `body[data-email]` and reports the fallback in `#formStatus`.

## 8. CSS / design system (`static/css/styles.css`)

- **Tokens**: `:root` defines light theme colors, gradients, glass surfaces, borders,
  text tiers, brand colors (`#0078d4` Azure blue, `#6d28d9` violet, `#0ea5a4` teal),
  shadows, radii (`--radius: 20px`), blur, easings and durations.
  `html[data-theme="dark"]` overrides the same variables.
- **Sections**: animated `.bg-orbs` background, `.glass` primitive, navbar, hero,
  skills, projects (screenshot preview + hover scroll), GitHub card, certifications,
  education banner, consulting pricing, footer, floating chat, contact form,
  process grid, FAQ accordion, `.reveal` scroll animations.
- **Accessibility**: `prefers-reduced-motion`, `forced-colors`, `(hover:none)`/
  `(pointer:coarse)` handling, visible focus states, skip link styles, responsive
  breakpoints at **1024px**, **960px**, **520px**.
- No CSS imports, no preprocessor, no build step. Modern CSS features used include
  `color-mix()`, `backdrop-filter`, custom properties and `clamp()`.

## 9. API contract (`api/contact`)

- Function app: Python, Azure Functions **v4** programming model (decorator-free legacy
  style: `main(req: func.HttpRequest) -> func.HttpResponse` plus `function.json`).
- Route: `POST /api/contact` (binding route `contact`, `authLevel: anonymous`).
- Request body: JSON `{ "name": string, "email": string, "message": string }`.
- Validation:
  - malformed JSON → `400 {"error": "Invalid JSON"}`
  - missing name/message or invalid email (regex `^[^@\s]+@[^@\s]+\.[^@\s]+$`) →
    `400 {"error": "Please provide a name, valid email and message."}`
  - `message` longer than 5000 chars → `400 {"error": "Message too long."}`
- Success: `200 {"ok": true, "message": "Message received. I'll get back to you soon."}`
- `deliver()` sends email only when **all** of `ACS_CONNECTION_STRING`,
  `SENDER_ADDRESS`, `TO_ADDRESS` are configured; otherwise it logs and returns.
  The ACS import is lazy, so the uncommented dependency is not required unless enabled.
- `api/local.settings.json` is gitignored and intentionally excluded from this pack.

## 10. Hosting and deployment

### Azure Static Web Apps

- `staticwebapp.config.json` (root = source of truth, copied into `public/` by the build):
  - `navigationFallback.rewrite: /index.html` with asset/metadata exclusions.
  - `responseOverrides.404.rewrite: /index.html`.
  - Cache policy: HTML no-cache/must-revalidate; `robots.txt`/`sitemap.xml` 1 hour;
    `/css/*`, `/js/*`, `/img/*` one year immutable.
  - Global security headers: `X-Content-Type-Options: nosniff`,
    `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`.
  - MIME overrides for `.svg` and `.webmanifest`.
- `public/` = SWA `app_location`; `api/` = SWA `api_location`; `output_location` empty
  because the workflow builds first and `skip_app_build: true`.

### GitHub Actions (`.github/workflows/azure-static-web-apps-calm-river-0bd571400.yml`)

- Triggers: `push` to `main`; `pull_request` to `main` (opened, synchronize, reopened,
  closed).
- Build job: checkout → Python 3.12 → `pip install -r requirements.txt` →
  `python build.py` → fetch GitHub OIDC ID token → `Azure/static-web-apps-deploy@v1`
  with `action: upload`.
- PR-close job: `action: close` to tear down the preview environment.
- **Do not rename the workflow file**: Azure OIDC federation depends on the exact
  generated filename noted in `README.md`.
- Deployment secret: `AZURE_STATIC_WEB_APPS_API_TOKEN_CALM_RIVER_0BD571400` (configured
  in the repository; never hard-code it).

## 11. Local development

```powershell
pip install -r requirements.txt
python build.py            # regenerate public/
python build.py --serve    # build, then serve at http://localhost:8005
```

- The `serve()` implementation binds **port 8005**, although the module docstring at
  the top of `build.py` still says 8000. README and behavior agree on 8005.
- Build is idempotent: it recreates `public/` each time.
- No test/lint tooling is configured. Verify changes by building and inspecting
  `public/index.html` and by loading the served site.
- Python is not installed in the current Repomix environment, so the pack was generated
  without running the build. The output is deterministic from source.

## 12. Common tasks and where to change them

| Task | Change |
|---|---|
| Update bio, stats, contact info, social links | `data.py` → `PROFILE`, `CONTACT`, `AVATAR` |
| Add/edit a project | `data.py` → append to `PROJECTS` (all keys used by the template; `accent` is injected as `--proj-accent`) |
| Add a skill or reorder groups | `data.py` → `SKILLS`, plus `ICONS` if a new icon key is needed |
| Add a certification | `data.py` → `CERTIFICATIONS`; add icon mapping if new issuer |
| Change consulting tiers / FAQ / process | `data.py` → `CONSULTING`, `FAQ`, `HOW_I_WORK` |
| Change page markup or add a section | `templates/index.html.j2`; add corresponding CSS/JS |
| Change colors, glass, spacing, breakpoints | `static/css/styles.css` tokens and section rules |
| Change animations or browser behavior | `static/js/main.js` |
| Change domain, title, description, social image | `data.py` → `SITE` (also update `static/site.webmanifest` and README references) |
| Enable email delivery | Uncomment `azure-communication-email` in `api/requirements.txt`; set `ACS_CONNECTION_STRING`, `SENDER_ADDRESS`, `TO_ADDRESS` in SWA Configuration |
| Enable GA4 / Search Console | Set `SITE["ga4_id"]` / `SITE["gsc_verification"]` in `data.py`, rebuild, redeploy |
| Regenerate favicons from the avatar | `python _make_favicon.py` (requires Pillow; overwrites `static/img/favicon-*`, `apple-touch-icon.png`, `favicon.ico`) |
| Regenerate the OG social card | Delete `static/img/og-image.png`, then run `python build.py` (Pillow required) |
| Change SWA routing/cache/security headers | `staticwebapp.config.json` (root; build copies it to `public/`) |

## 13. Conventions, gotchas and known inconsistencies

- **Source of truth**: edit `static/`, `templates/`, `data.py`; never `public/`.
- `public/` is gitignored and regenerated — do not add it to commits.
- Root `staticwebapp.config.json` is copied into `public/`; both exist after a build but
  only the root copy is source.
- Static asset URLs are relative (`css/...`, `js/...`, `img/...`); root metadata uses
  absolute paths (`/favicon.ico`, `/site.webmanifest`).
- The template hard-codes `?v=` cache-busting strings; bump them when editing CSS/JS.
- Remote images/services are expected to fail sometimes; the template/JS implement
  layered fallbacks. Preserve these when refactoring.
- `PROFILE["role"]` currently reads `"Solution Architech"` (typo for "Architect"); the
  hero uses `profile.role.split('·')[0].strip()`. Change content in `data.py` only.
- `SITE["ga4_id"]` is a placeholder (`G-XXXXXXXXXX`); GA is intentionally inactive until
  replaced. `SITE["gsc_verification"]` is empty.
- `og-image.png` is checked in under `static/img/`; `ensure_og_image()` only generates it
  when missing and silently skips if Pillow is unavailable.
- The `api/requirements.txt` ACS dependency is commented out; `deliver()` catches the
  import failure, so contact submissions still succeed (log-only) without it.
- `.github/prompts/**` (≈4.4 MB) is an unrelated AI design-skill library and is
  intentionally excluded from this pack to keep the context focused. It is not loaded
  by the site or the API.
- There are no automated tests, linters, or formatters. `build.py` + manual browser
  verification is the verification path.
- Git history in this pack is included for context; the repository is a linear `main`
  branch with feature merges.

## 14. How an LLM should use this pack

1. Start with `data.py`, `build.py`, then `templates/index.html.j2` — they define the
   content model, build pipeline, and rendered structure.
2. Treat `public/` as non-existent (it is generated and excluded).
3. Use the file map above to jump directly to styles, behavior, hosting config, or API.
4. When proposing changes, preserve the dependency-free design: no new build tooling,
   no framework, no external JS libraries. Keep Python-only build and vanilla CSS/JS.
5. When editing content, prefer `data.py`; when editing presentation, prefer the
   template + CSS; keep accessibility (ARIA, reduced motion, focus states) intact.

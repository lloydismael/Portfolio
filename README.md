# Lloyd Ismael — Portfolio

A professional portfolio **written in Python** (Jinja2 static-site generator) and
architected for **Azure Static Web Apps**, with a **Python Azure Functions** API for the
contact form.

## Design — "Control Plane" (Dec 2026 redesign)
An editorial, ops-console look: Bricolage Grotesque display type, Instrument Serif
accents, JetBrains Mono labels, ink/paper palette with Azure-blue + signal-lime accents.

| Interaction | Where | Code |
|---|---|---|
| Boot sequence (once per session, skippable) | page load | `runBoot()` |
| Interactive cloud-topology canvas (follows the cursor) | hero | `initCanvas()` |
| Per-letter name reveal, typewriter roles, decoding stat counters | hero | `splitChars()`, `initTyper()`, `initCounters()` |
| 3D-tilt "access badge" profile card | hero | `[data-tilt]` |
| Skill marquee that speeds up with scroll velocity | below hero | `initMarquee()` |
| Scroll-scrubbed bio (words light up as you read) | About | `[data-scrub]` |
| Filterable stack + credentials grids | Stack, Credentials | `initFilters()` |
| Pinned horizontal project gallery with live screenshots | Work | `initH()`, `initPreviews()` |
| Self-drawing process rail | How I work | scroll loop |
| Animated FAQ accordion | FAQ | `initFaq()` |
| Floating-label form, copy-to-clipboard + toast | Contact | `initForm()`, `copy()` |
| Command palette — **Ctrl/⌘ K** or **/**; **T** toggles theme | global | `initPalette()` |
| Custom cursor, magnetic buttons, pointer spotlight borders | global (mouse only) | `initCursor()`, `initPointerFx()` |
| Hide-on-scroll nav with sliding pill, progress bar, back-to-top ring | global | `initNav()`, `onScroll()` |

All motion is disabled under `prefers-reduced-motion`; touch devices get the
simplified layout (no cursor, no pinning).

## Features
- ✨ "Control Plane" design with **light/dark mode** (follows the OS until you choose)
- 🧩 **Official technology icons** (Devicon + bundled SVGs) across skills, certs & education
- 📈 Live **GitHub activity** for [`lloydismael`](https://github.com/lloydismael) (contribution graph + stats, theme-synced)
- 🗂️ **Projects**: Request Hub, Azure CSP Calculator, Learning Development Portal, Puto Copy, Seller Development Request Form, PesoPath
- 💼 **Consulting tiers** (Advisory → Build & Deploy → Managed Partner)
- 💬 **Floating chat button** + contact form → message directly via **SMS or email**
- 🐍 100% Python build pipeline, no Node build step

## Project structure
```
portfolio/
├─ build.py                 # Python static-site generator (Jinja2)
├─ data.py                  # ← EDIT THIS: all your content (CV wording, contact, links)
├─ templates/index.html.j2  # page template
├─ static/                  # css, js, bundled svg icons (source)
├─ public/                  # GENERATED output — this is what SWA serves
├─ api/                     # Python Azure Functions (contact endpoint)
│  ├─ contact/__init__.py
│  ├─ host.json
│  └─ requirements.txt
├─ staticwebapp.config.json # routing, security headers
└─ .github/workflows/       # CI/CD to Azure Static Web Apps
```

## 1) Personalize
Open **`data.py`** and update:
- `CONTACT` → your real **email** and **phone** (the phone drives the SMS button; use international format like `+639171234567`)
- `PROFILE`, `SKILLS`, `PROJECTS`, `CERTIFICATIONS`, `EDUCATION`, `CONSULTING` → paste your exact CV wording

## 2) Build & preview locally
```bash
pip install -r requirements.txt
python build.py --serve
# open http://localhost:8005
```
`python build.py` (without `--serve`) just regenerates `public/`.

## 3) Deploy to Azure Static Web Apps
**Option A — GitHub (recommended):**
1. Push this folder to a GitHub repo (e.g. `lloydismael/portfolio`).
2. In the Azure Portal → **Create a resource → Static Web App**.
3. Connect the repo. When asked for build details, either use the included
   workflow or set: **App location** `public`, **Api location** `api`, **Output location** empty.
4. Azure adds a deployment secret (for this app: `AZURE_STATIC_WEB_APPS_API_TOKEN_CALM_RIVER_0BD571400`) and the workflow deploys on every push. Keep the generated workflow filename (`azure-static-web-apps-calm-river-0bd571400.yml`); Azure OIDC auth requires that exact name.

**Option B — SWA CLI:**
```bash
npm i -g @azure/static-web-apps-cli
python build.py
swa deploy ./public --api-location ./api --env production
```

## 4) (Optional) Enable real email delivery
The contact endpoint validates & logs by default. To actually send mail, add these
app settings to the Static Web App (Configuration) and uncomment
`azure-communication-email` in `api/requirements.txt`:
- `ACS_CONNECTION_STRING`
- `SENDER_ADDRESS`
- `TO_ADDRESS`

Without configuration, the front-end gracefully falls back to opening the visitor's
email client via `mailto:` — so the form always works.

## Notes
- The SMS (`sms:`) and email (`mailto:`) links open the visitor's native apps.
- Dev logos load from the Devicon CDN; Power Platform, Azure Functions, Immich and the
  graduation icon are bundled locally in `static/img/` so nothing renders broken.
- Canonical domain is **https://lloydismael.com**. Map both the apex and `www` in the SWA **Custom domains** blade, then redirect `www` → apex so Search Console does not split equity.
- Product demos (CSP calculator, LDP, Puto Copy) stay on `*.clouditechsolution.com` and are not the homepage.

## 5) Search Console + GA4 (after first production deploy)
1. In [Google Search Console](https://search.google.com/search-console), add a **Domain** property for `lloydismael.com` (DNS TXT is preferred). The HTML meta tag is already templated: paste the token into `SITE["gsc_verification"]` in `data.py` if you cannot use DNS.
2. Submit `https://lloydismael.com/sitemap.xml` and request indexing of `/`.
3. Create a GA4 property for `lloydismael.com`, paste the Measurement ID into `SITE["ga4_id"]` in `data.py` (replace `G-XXXXXXXXXX`), then rebuild and redeploy. The gtag snippet is omitted until that placeholder is replaced.
4. Confirm URL Inspection shows canonical `https://lloydismael.com/` and that `/robots.txt` and `/sitemap.xml` are not rewritten to the homepage.

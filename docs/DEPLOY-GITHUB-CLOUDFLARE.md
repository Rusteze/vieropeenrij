# Deploy: GitHub + alles op Cloudflare

Je project heeft **twee Cloudflare Workers** + **één D1-database**:

| Onderdeel | Config-bestand | Deploy-commando |
|-----------|----------------|-----------------|
| **Next.js** (OpenNext) | `wrangler.jsonc` | `npm run deploy` of `npm run cf:deploy` |
| **REST API** + **D1** | `wrangler.api.toml` | `npm run worker:deploy` |

Lokaal draait de API met `npm run worker:dev` (poort 8787). De Next-app: `npm run dev` (zoals voorheen).

---

## Deel 1 — Code op GitHub

```bash
cd /path/to/vieropeenrij
git add -A
git status   # geen .env / .dev.vars; wel .env.example
git commit -m "..."
git push origin main
```

---

## Deel 2 — Cloudflare CLI

```bash
npx wrangler login
```

---

## Deel 3 — D1 + API-worker

### 3.1 Database (eenmalig)

```bash
npx wrangler d1 create vier_op_een_rij_db
```

Zet de **`database_id`** in **`wrangler.api.toml`** (veld `database_id`).

### 3.2 Migraties (remote)

```bash
npm run d1:migrate:remote
```

### 3.3 Data op productie-D1

`d1:rebuild:from-csv:local` vult alleen **lokale** Miniflare-SQLite. Voor productie: import/export of script tegen **remote** D1 ([D1 import/export](https://developers.cloudflare.com/d1/best-practices/import-export/)).

### 3.4 CORS (`ALLOWED_ORIGINS`)

In **`wrangler.api.toml`** onder `[vars]` alle exacte origins van je **Next-worker** (nadat die live staat), bijvoorbeeld:

```toml
ALLOWED_ORIGINS = "https://vieropeenrij.<jouw-subdomain>.workers.dev,https://jouw-domein.nl"
```

Geen wildcard; `https` exact zoals de browser.

### 3.5 API deployen

```bash
npm run worker:deploy
```

Noteer de **API-URL** (bijv. `https://vier-op-een-rij-api.<subdomain>.workers.dev`).

---

## Deel 4 — Next.js (OpenNext) deployen

### 4.1 Omgevingsvariabelen (build + runtime)

Zet vóór `npm run deploy` (lokaal in `.env.production` of in het Cloudflare-build-dashboard):

| Variabele | Waarde |
|-----------|--------|
| `NEXT_PUBLIC_API_BASE_URL` | URL uit **deel 3.5** (geen trailing slash) |
| `NEXT_PUBLIC_SITE_URL` | Publieke URL van **deze** Next-worker na eerste deploy (zie 4.3), of je custom domein |

Optioneel: `NEXT_PUBLIC_CONTACT_EMAIL`.

### 4.2 Lokaal builden

```bash
npx opennextjs-cloudflare build
```

Of preview: `npm run preview`.

### 4.3 Deploy Next-worker

```bash
npm run deploy
```

(of `npm run cf:deploy` — hetzelfde)

Noteer de URL van de Next-app (Wrangler output), bijv. `https://vieropeenrij.<subdomain>.workers.dev`.

### 4.4 CORS opnieuw

Voeg die **frontend-URL** toe aan `ALLOWED_ORIGINS` in `wrangler.api.toml` en run opnieuw:

```bash
npm run worker:deploy
```

---

## Deel 5 — GitHub → automatische builds (Workers Builds)

Je kunt **twee** Workers-projecten koppelen aan dezelfde repo (of één pipeline met matrix):

1. **Next-worker** — build: `npm ci && npx opennextjs-cloudflare build`, deploy: `npx wrangler deploy` (gebruikt `wrangler.jsonc`).
2. **API-worker** — deploy: `npm ci && npm run worker:deploy` (gebruikt `wrangler.api.toml`).

Zie [Cloudflare Workers — CI/CD](https://developers.cloudflare.com/workers/ci-cd/builds/).  
**Pages** (`*.pages.dev`) is voor deze setup **niet** verplicht: OpenNext publiceert naar **Workers**.

### Cloudflare “Pages”-wizard (als je die al open had)

- Gebruik **geen** lege “static site”-build.
- Voor **alleen** de Next-app: build bijv. `npm ci && npx opennextjs-cloudflare build` en kies het type dat bij **Workers + Git** hoort, of gebruik **Workers** → **Create** → **Connect Git** i.p.v. klassieke static Pages.

---

## Checklist

- [ ] `database_id` in `wrangler.api.toml` = productie-D1
- [ ] `d1:migrate:remote` + data op remote D1
- [ ] API gedeployed; `NEXT_PUBLIC_API_BASE_URL` wijst naar API
- [ ] Next gedeployed; `NEXT_PUBLIC_SITE_URL` = Next-URL of domein
- [ ] `ALLOWED_ORIGINS` bevat **beide** relevante frontend-URL(s); API opnieuw gedeployed
- [ ] Geen `.env` / `.dev.vars` in Git

---

## Snelle commando’s

```bash
# API
npm run worker:deploy

# Next (frontend)
npm run deploy
```

R2-cache voor OpenNext is optioneel; zie [OpenNext caching](https://opennext.js.org/cloudflare/caching).

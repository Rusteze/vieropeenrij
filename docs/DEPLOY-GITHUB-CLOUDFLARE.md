# Deploy: GitHub + Cloudflare (stap voor stap)

Je project heeft **twee onderdelen**:

| Onderdeel | Wat het is | Waar het draait |
|-----------|------------|-----------------|
| **API** | Cloudflare Worker + D1 (`worker/`, `wrangler.toml`) | Workers + D1 |
| **Frontend** | Next.js (`src/`) | Zie keuze hieronder |

---

## Deel 1 — Code op GitHub

### 1.1 Eén repo voor het hele project

In de map `vieropeenrij` (niet je home directory) hoort **één** Git-repository te staan. Controleer:

```bash
cd /path/to/vieropeenrij
git status
```

### 1.2 Bestanden committen

```bash
git add -A
git status   # controleer dat .env / .env.local niet bij zitten; .env.example wel
git commit -m "Initial commit: Vier-op-een-rij"
```

### 1.3 Repository op GitHub aanmaken

1. Ga naar [github.com/new](https://github.com/new).
2. Naam kiezen (bijv. `vieropeenrij`).
3. **Public** of **Private**.
4. **Geen** README, .gitignore of licentie toevoegen (die heb je al lokaal).
5. **Create repository**.

### 1.4 Remote toevoegen en pushen

Vervang `JOUW-GITHUB` en `REPO-NAAM`:

```bash
git remote add origin https://github.com/JOUW-GITHUB/REPO-NAAM.git
git branch -M main
git push -u origin main
```

Daarna staat je code op GitHub.

---

## Deel 2 — Cloudflare: account en CLI

### 2.1 Account

1. Maak of log in op [dash.cloudflare.com](https://dash.cloudflare.com).
2. Workers & Pages is beschikbaar op het gratis plan (met limieten).

### 2.2 Wrangler inloggen (op je laptop)

```bash
cd /path/to/vieropeenrij
npx wrangler login
```

Browser opent; autorisatie accepteren.

### 2.3 D1-database aanmaken (productie)

```bash
npx wrangler d1 create vier_op_een_rij_db
```

In de output staat een **database_id** (UUID). Die heb je zo nodig.

### 2.4 `wrangler.toml` bijwerken

Open `wrangler.toml` en zet:

```toml
database_id = "JE-ECHTE-UUID-HIER"
```

Laat `database_name` en `binding` gelijk aan wat nu staat (`vier_op_een_rij_db` / `DB`).

### 2.5 Migraties op remote D1

```bash
npm run d1:migrate:remote
```

### 2.6 Dataset op productie-D1

Het script `d1:rebuild:from-csv:local` vult alleen de **lokale** SQLite. Voor productie heb je één van deze opties:

- **Handmatig**: data exporteren van lokaal (Wrangler `d1 export`) en importeren op remote, of
- Een **eenmalige** SQL/script-run tegen de remote D1 (zie [D1 import](https://developers.cloudflare.com/d1/best-practices/import-export/)).

Zonder `cues` / `cue_aggregates` werkt het spel niet.

### 2.7 CORS (`ALLOWED_ORIGINS`)

Als je frontend op `https://jouw-site.pages.dev` of een eigen domein draait, moet die exact in `wrangler.toml` onder `[vars]`:

```toml
ALLOWED_ORIGINS = "https://jouw-domein.nl,https://jouw-project.pages.dev"
```

Geen wildcard; `https` precies zoals in de browser.

### 2.8 Worker deployen (API)

```bash
npm run worker:deploy
```

Noteer de **Worker-URL** (bijv. `https://vier-op-een-rij-api.<subdomain>.workers.dev`).

---

## Deel 3 — Frontend (Next.js): twee realistische opties

### Optie A — Alles bij Cloudflare (Next.js op Workers via OpenNext)

Geschikt als je **één** platform wilt. Vereist extra setup: `@opennextjs/cloudflare` en een **aparte** Wrangler-config voor de Next-app (je API gebruikt al `wrangler.toml`).

1. Lees: [OpenNext Cloudflare – Get Started](https://opennext.js.org/cloudflare/get-started).
2. Voer uit (in de projectroot):  
   `npx @opennextjs/cloudflare migrate`  
   en volg de CLI; los eventuele conflict met de bestaande `wrangler.toml` op (bijv. API-config hernoemen naar `wrangler.api.toml` en deployen met `wrangler deploy -c wrangler.api.toml`).
3. Zet op Cloudflare (of in Git build environment) o.a.:

   - `NEXT_PUBLIC_API_BASE_URL` = URL van je **API-Worker** (deel 2.8)
   - `NEXT_PUBLIC_SITE_URL` = publieke URL van de **Next-site**

**Let op:** twee Workers (API + Next) = twee deploy-commando’s of twee GitHub Actions / twee projecten in het dashboard.

### Optie B — Eenvoudig: GitHub + Vercel voor Next, Cloudflare alleen voor API (aanbevolen om snel live te gaan)

1. Maak op [vercel.com](https://vercel.com) een project en **Import Git Repository** → kies je GitHub-repo.
2. Framework: **Next.js** (automatisch).
3. **Environment variables** (Production):

   - `NEXT_PUBLIC_API_BASE_URL` = Worker-URL uit deel 2.8  
   - `NEXT_PUBLIC_SITE_URL` = je Vercel-URL of custom domein  
   - Optioneel: `NEXT_PUBLIC_CONTACT_EMAIL`

4. Deploy. Voeg je Vercel-URL toe aan `ALLOWED_ORIGINS` in `wrangler.toml` en deploy de Worker opnieuw (`npm run worker:deploy`).

Zo blijft Cloudflare verantwoordelijk voor **D1 + API**, en Vercel voor het **Next.js**-frontend (veel teams doen dit zo).

---

## Deel 4 — GitHub → automatische deploy (optioneel)

### Cloudflare Workers (API)

- [Workers Builds / Git integration](https://developers.cloudflare.com/workers/ci-cd/): koppel de repo; build commando bijv. `npm ci && npm run worker:deploy` (of alleen deploy als build al in CI zit).

### Vercel (Optie B)

- Koppel repo; elke push naar `main` triggert een nieuwe deployment.

---

## Checklist vóór je “live” gaat

- [ ] Geen secrets in Git (alleen `.env.example` als voorbeeld).
- [ ] `database_id` in `wrangler.toml` is de **productie**-D1.
- [ ] `d1:migrate:remote` gedraaid en **data** geladen.
- [ ] `ALLOWED_ORIGINS` bevat de **echte** frontend-URL(s).
- [ ] `NEXT_PUBLIC_API_BASE_URL` op de frontend = API-Worker-URL (zonder trailing slash).
- [ ] Privacy: optioneel `NEXT_PUBLIC_CONTACT_EMAIL` gezet.

---

## Snelle commando’s (samenvatting)

```bash
# GitHub
git add -A && git commit -m "..." && git push origin main

# Cloudflare API (na database_id + CORS + data)
npm run d1:migrate:remote
npm run worker:deploy
```

Voor vragen over **OpenNext + bestaande API-worker** in één repo is het handig om de Wrangler-configs te splitsen (`wrangler.toml` voor Next na migrate, `wrangler.api.toml` voor de huidige API) — dat kun je in een vervolgstap doen als je Optie A wilt.

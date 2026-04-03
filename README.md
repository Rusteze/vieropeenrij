# Vier-op-een-rij (MVP)

Production-ready MVP voor een Nederlandse woordassociatiegame:
- Next.js (App Router, TypeScript)
- Tailwind + shadcn/ui
- Cloudflare Worker API
- Cloudflare D1 database

## Routes

- `/` startpagina
- `/game` singleplayer (4 woorden)
- `/result` eindresultaat + top 5 per woord + streak
- `/study` dataverzameling (18 woorden, geen scoring)
- `/hall-of-fame` leaderboard op beste streak

## Lokale setup

1. Installeer dependencies:
```bash
npm install
```

2. D1 migraties uitvoeren:
```bash
npm run d1:migrate:local
```

3. Dataset opbouwen vanuit `data/swow-nl.template.csv`:
```bash
npm run d1:rebuild:from-csv:local
```

4. API starten:
```bash
npm run worker:dev
```

5. Frontend starten (nieuw terminalvenster):
```bash
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8787 npm run dev
```

## CSV seed (gebruik deze)

Bestand: `data/swow-nl.template.csv`

CSV-formaat:
```csv
cue,response,count
Amerikaans,trump,18
Amerikaans,hamburger,15
```

- `cue` = stimuluswoord
- `response` = associatie
- `count` = frequentie (hogere waarde = vaker gegeven)

De seed vult:
- `cues` met unieke woorden
- `cue_aggregates` met de geaggregeerde associaties en counts

## API endpoints

- `GET /v1/game?count=4`
- `POST /v1/response`
- `GET /v1/aggregate?cue=woord`
- `POST /v1/streak/update`
- `GET /v1/leaderboard`

## Moeilijkheidsmix per game

Voor games van 4 woorden kiest de API automatisch:
- meestal `3 easy + 1 hard`
- soms `2 easy + 2 hard`

De buckets `easy/medium/hard` worden berekend vanuit de seeddataset (`cue_aggregates`):
- `entropy_score` (spreiding van associaties)
- `top_share` (dominantie van top-associatie)

Lage entropy + hoge top_share => makkelijker.

## Anti-spam

- Max 1 response per cue per user per dag
- Basic rate limiting per IP
- Validatie op lege/ongeldige input

## Beveiliging (zonder extra stappen voor spelers)

- **CORS**: geen wildcard; alleen origins uit `ALLOWED_ORIGINS` in `wrangler.api.toml` (voeg je productie-URL toe).
- **API**: security headers (`nosniff`, geen framing, enz.), maximale JSON-bodygrootte, `user_id` moet een geldige **UUID** zijn.
- **Invoer**: besturingstekens en `<`/`>` worden server-side gestript; SQL via prepared statements.
- **Frontend**: basis security headers via `next.config.ts`; React rendert tekst escaped (geen `dangerouslySetInnerHTML` op spelersinvoer).

Volledige content-moderatie of accounts zijn bewust niet ingebouwd (anders krijg je wrijving bij spelers).

## Productie

**Stap-voor-stap (GitHub + Cloudflare, incl. frontend-keuzes):** zie [`docs/DEPLOY-GITHUB-CLOUDFLARE.md`](docs/DEPLOY-GITHUB-CLOUDFLARE.md).

### Frontend (Next.js)

1. Kopieer `.env.example` naar `.env.local` en pas aan, of configureer dezelfde variabelen in je host (Vercel, enz.):
   - **`NEXT_PUBLIC_API_BASE_URL`** — publieke URL van de Worker (verplicht in productie; zonder deze waarde faalt de client bij API-calls).
   - **`NEXT_PUBLIC_SITE_URL`** — canonieke site-URL (`https://…`) voor metadata, sitemap en robots.
   - **`NEXT_PUBLIC_CONTACT_EMAIL`** (optioneel) — wordt op de privacypagina als contact voor privacyvragen getoond.
2. **Alles op Cloudflare**: build/deploy met OpenNext — `npm run deploy` (gebruikt `wrangler.jsonc`). Lokaal testen: `npm run preview`.  
   Alleen Node-hosting: `npm run build` en `npm run start`.
3. Kwaliteit: `npm run lint` en `npm test` vóór release.

### API (Cloudflare Worker + D1)

1. Maak een D1-database in het Cloudflare-dashboard (of `wrangler d1 create vier_op_een_rij_db`) en zet **`database_id`** in **`wrangler.api.toml`** op de echte UUID.
2. Migraties op remote: `npm run d1:migrate:remote`.
3. **Data**: vul `cue_aggregates` / `cues` op productie (bijv. export vanuit lokaal na `d1:rebuild:from-csv:local`, of aangepaste import). Het script `d1:rebuild:from-csv:local` is alleen voor de lokale sqlite-file.
4. **`ALLOWED_ORIGINS`** in **`wrangler.api.toml`**: voeg exacte `https://`-origins van je Next-site (OpenNext-worker) toe, komma-gescheiden.
5. API deployen: `npm run worker:deploy`. Next (OpenNext): `npm run deploy` (zie `docs/DEPLOY-GITHUB-CLOUDFLARE.md`).
6. Controleer dat `NEXT_PUBLIC_API_BASE_URL` op de frontend exact overeenkomt met de Worker-URL (inclusief `https`, geen trailing slash).

### Checklist

- [ ] `NEXT_PUBLIC_API_BASE_URL` en `NEXT_PUBLIC_SITE_URL` gezet op hosting
- [ ] `wrangler.api.toml`: `database_id` en D1-data aanwezig op remote
- [ ] `ALLOWED_ORIGINS` bevat productie-frontend-URL(s)
- [ ] `npm run lint`, `npm test`, `npm run build` slagen

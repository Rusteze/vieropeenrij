# Matching: client ↔ worker-pariteit

De logica om een gebruikersantwoord te vergelijken met de top-associaties staat op twee plekken. Die moeten **functioneel gelijk** blijven.

## Locaties

| Omgeving | Bestand | Functie(s) |
|----------|---------|------------|
| Browser (Next.js) | `src/lib/matching.ts` | `findTopMatch` |
| Cloudflare Worker | `worker/src/index.ts` | `findTopMatchRank`, `damerauLevenshtein`, `typoThreshold` |

Normalisatie van tekst gebeurt via `normalizeResponse` in `src/lib/text.ts` (client). De worker heeft een eigen normalisatiepad dat hetzelfde gedrag moet nabootsen voor consistente scores.

## Invarianten (niet zomaar wijzigen)

- **Damerau–Levenshtein**-afstand tussen genormaliseerde strings.
- **`typoThreshold(l)`**: korte woorden ≤4 → max 1 fout; anders max 2.
- **Fuzzy-match** alleen als `distance <= threshold` én relatieve afstand `≤ 0.34` (zie client `findTopMatch`).
- Wijzigingen aan drempels of algoritme: **beide** implementaties bijwerken en client-tests (`src/lib/matching.test.ts`) draaien.

## Toekomst

Een gedeelde module (bijv. alleen pure functies in `src/lib/` die de worker via een build-stap importeert) zou duplicatie kunnen wegnemen; tot die tijd geldt deze documentatie als checklist bij elke aanpassing.

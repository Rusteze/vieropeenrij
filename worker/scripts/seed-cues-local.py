import csv
import json
import math
import sqlite3
import unicodedata
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
CSV_PATH = ROOT / "data" / "swow-nl.template.csv"
TAAL_POLICY_PATH = ROOT / "data" / "taal-policy.json"
D1_DIR = ROOT / ".wrangler" / "state" / "v3" / "d1" / "miniflare-D1DatabaseObject"

with TAAL_POLICY_PATH.open(encoding="utf-8") as policy_file:
    BELGIAN_TO_NL: dict[str, str] = json.load(policy_file)["belgianToNl"]


def to_nl_variant(text: str) -> str:
    normalized = normalize_response(text)
    return BELGIAN_TO_NL.get(normalized, text.strip())


def normalize_response(text: str) -> str:
    value = text.lower().strip()
    value = unicodedata.normalize("NFD", value)
    value = "".join(ch for ch in value if unicodedata.category(ch) != "Mn")
    value = " ".join(value.split())
    return value[:50]


def get_d1_sqlite_path() -> Path:
    candidates = sorted(
        [p for p in D1_DIR.glob("*.sqlite") if p.name != "metadata.sqlite"],
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    if not candidates:
        raise RuntimeError("Geen lokale D1 sqlite-file gevonden. Draai eerst een migratie.")
    return candidates[0]


def main() -> None:
    if not CSV_PATH.exists():
        raise RuntimeError(f"CSV niet gevonden: {CSV_PATH}")

    sqlite_path = get_d1_sqlite_path()
    conn = sqlite3.connect(sqlite_path)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    cursor = conn.cursor()

    cue_original = {}
    # Map om duplicaten (zelfde cue + response_norm) op te tellen i.p.v. over te schrijven.
    # key = (cue_key, response_norm) -> (response_raw, summed_count)
    aggregate_map: dict[tuple[str, str], tuple[str, int]] = {}

    with CSV_PATH.open("r", encoding="utf-8", newline="") as file:
        reader = csv.DictReader(file)
        expected = ["cue", "response", "count"]
        if reader.fieldnames != expected:
            raise RuntimeError("CSV header moet exact zijn: cue,response,count")

        for row in reader:
            cue = to_nl_variant((row.get("cue") or "").strip())
            response = to_nl_variant((row.get("response") or "").strip())
            count_raw = (row.get("count") or "").strip()
            try:
                count = int(count_raw)
            except ValueError:
                continue
            if not cue or not response or count <= 0:
                continue

            cue_key = cue.lower()
            cue_original.setdefault(cue_key, cue)
            response_norm = normalize_response(response)
            key = (cue_key, response_norm)
            if key not in aggregate_map:
                aggregate_map[key] = (response, count)
            else:
                existing_raw, existing_count = aggregate_map[key]
                # We houden de eerste raw-variant aan, en tellen alleen op.
                aggregate_map[key] = (existing_raw, existing_count + count)

    aggregate_rows = [
        (cue_key, response_raw, response_norm, count)
        for (cue_key, response_norm), (response_raw, count) in aggregate_map.items()
    ]

    if not cue_original or not aggregate_rows:
        raise RuntimeError("Geen geldige data gevonden in CSV.")

    cursor.execute("DELETE FROM cue_aggregates")

    cue_values = [(cue,) for cue in cue_original.values()]
    cursor.executemany("INSERT OR IGNORE INTO cues (word) VALUES (?)", cue_values)

    cue_id_map = {
        row[1].lower(): row[0]
        for row in cursor.execute("SELECT id, word FROM cues")
    }

    upserts = []
    for cue_key, response_raw, response_norm, count in aggregate_rows:
        cue_id = cue_id_map.get(cue_key)
        if cue_id is None:
            continue
        upserts.append((cue_id, response_raw, response_norm, count))

    cursor.executemany(
        """
        INSERT INTO cue_aggregates (cue_id, response_raw, response_norm, count)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(cue_id, response_norm) DO UPDATE SET
          response_raw = excluded.response_raw,
          count = excluded.count
        """,
        upserts,
    )

    cue_rows = {}
    for cue_id, response_norm, count in cursor.execute(
        "SELECT cue_id, response_norm, count FROM cue_aggregates"
    ):
        cue_rows.setdefault(cue_id, []).append((response_norm, count))

    difficulty = []
    for cue_id, rows in cue_rows.items():
        total = sum(count for _, count in rows)
        if total <= 0:
            entropy_norm = 1.0
            top_share = 0.0
        else:
            entropy = 0.0
            for _, count in rows:
                p = count / total
                entropy += -p * math.log2(p)
            max_entropy = math.log2(len(rows)) if len(rows) > 1 else 1.0
            entropy_norm = entropy / max_entropy if max_entropy > 0 else 1.0
            top_share = max(count for _, count in rows) / total

        difficulty_score = entropy_norm - top_share
        difficulty.append((cue_id, entropy_norm, top_share, difficulty_score))

    sorted_scores = sorted(difficulty, key=lambda row: row[3])
    easy_idx = int(len(sorted_scores) * 0.4)
    hard_idx = int(len(sorted_scores) * 0.75)
    easy_cutoff = sorted_scores[easy_idx][3] if sorted_scores else 0.0
    hard_cutoff = sorted_scores[hard_idx][3] if sorted_scores else 0.0

    updates = []
    for cue_id, entropy_norm, top_share, difficulty_score in difficulty:
        if difficulty_score <= easy_cutoff:
            bucket = "easy"
        elif difficulty_score >= hard_cutoff:
            bucket = "hard"
        else:
            bucket = "medium"
        updates.append((entropy_norm, top_share, bucket, cue_id))

    cursor.executemany(
        """
        UPDATE cues
        SET entropy_score = ?, top_share = ?, difficulty_bucket = ?
        WHERE id = ?
        """,
        updates,
    )

    conn.commit()
    conn.close()

    print(
        f"Seed voltooid: {len(cue_original)} cues, {len(upserts)} aggregaatregels, {len(updates)} moeilijkheidsprofielen"
    )


if __name__ == "__main__":
    main()

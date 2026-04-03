import json
from pathlib import Path

import sqlite3
import unicodedata


ROOT = Path(__file__).resolve().parents[2]
WORDS_PATH = ROOT / "data" / "words.txt"
TAAL_POLICY_PATH = ROOT / "data" / "taal-policy.json"
D1_DIR = ROOT / ".wrangler" / "state" / "v3" / "d1" / "miniflare-D1DatabaseObject"


def get_d1_sqlite_path() -> Path:
    candidates = sorted(
        [p for p in D1_DIR.glob("*.sqlite") if p.name != "metadata.sqlite"],
        key=lambda p: p.stat().st_mtime,
        reverse=True,
    )
    if not candidates:
        raise RuntimeError("Geen lokale D1 sqlite-file gevonden. Draai eerst een migratie.")
    return candidates[0]


def normalize_response(text: str) -> str:
    value = text.lower().strip()
    value = unicodedata.normalize("NFD", value)
    value = "".join(ch for ch in value if unicodedata.category(ch) != "Mn")
    value = " ".join(value.split())
    return value[:50]


def main() -> None:
    if not WORDS_PATH.exists():
        raise RuntimeError(f"words.txt niet gevonden: {WORDS_PATH}")

    with TAAL_POLICY_PATH.open(encoding="utf-8") as policy_file:
        taal_policy = json.load(policy_file)
    belgian_to_nl: dict[str, str] = taal_policy["belgianToNl"]

    def to_nl_variant(text: str) -> str:
        normalized = normalize_response(text)
        return belgian_to_nl.get(normalized, text.strip())

    sqlite_path = get_d1_sqlite_path()
    conn = sqlite3.connect(sqlite_path)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    cursor = conn.cursor()

    inserted = 0
    seen = set()

    with WORDS_PATH.open("r", encoding="utf-8") as file:
        for raw in file:
            raw = (raw or "").strip()
            if not raw:
                continue
            word = to_nl_variant(raw)
            word_key = word.lower()
            if not word_key or word_key in seen:
                continue
            seen.add(word_key)

            cursor.execute("INSERT OR IGNORE INTO cues (word) VALUES (?1)", (word,))
            # SQLite doesn't reliably give "rows inserted" for OR IGNORE via rowcount in all cases,
            # so we check existence after insert attempt is not worth it; instead we just count unique words.
            inserted += 1

    conn.commit()
    conn.close()

    print(f"Loaded cue words from words.txt: {len(seen)} unieke woorden (INSERT OR IGNORE).")


if __name__ == "__main__":
    main()


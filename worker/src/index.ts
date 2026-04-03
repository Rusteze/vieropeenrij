import taalPolicy from "../../data/taal-policy.json";
import {
  MAX_AGGREGATE_LIMIT,
  MAX_CUE_PARAM_LENGTH,
  MAX_JSON_BYTES,
  MAX_MATCHES_ARRAY,
  MAX_RESPONSE_LENGTH,
  MAX_USERNAME_LENGTH,
  MIN_USERNAME_LENGTH,
  UUID_RE,
} from "./constants";
import type { Env } from "./env";
import { handleOptions, json } from "./http";

type RateEntry = { count: number; windowStart: number };
const RATE_MAP = new Map<string, RateEntry>();

const BELGIAN_TO_NL: Record<string, string> = taalPolicy.belgianToNl;

function sanitizeUserText(input: string): string {
  return input
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[<>]/g, "")
    .trim();
}

function isValidUuid(value: string): boolean {
  return UUID_RE.test(value);
}

async function readJsonBody<T>(request: Request): Promise<T | null> {
  const cl = request.headers.get("content-length");
  if (cl && Number(cl) > MAX_JSON_BYTES) return null;
  const text = await request.text();
  if (text.length > MAX_JSON_BYTES) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function damerauLevenshtein(a: string, b: string): number {
  const matrix: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0),
  );
  for (let i = 0; i <= a.length; i += 1) matrix[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) matrix[0][j] = j;

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + cost);
      }
    }
  }
  return matrix[a.length][b.length];
}

function typoThreshold(length: number): number {
  if (length <= 4) return 1;
  if (length <= 8) return 2;
  return 2;
}

async function canonicalizeResponseForCue(
  db: D1Database,
  cueId: number,
  inputRaw: string,
  inputNorm: string,
): Promise<{ raw: string; norm: string }> {
  const candidates = await db.prepare(
    `WITH seed AS (
        SELECT response_raw AS raw, response_norm AS norm, count AS weight
        FROM cue_aggregates
        WHERE cue_id = ?1
      ),
      live AS (
        SELECT MIN(response_raw) AS raw, response_norm AS norm, COUNT(*) AS weight
        FROM responses
        WHERE cue_id = ?1
        GROUP BY response_norm
        HAVING COUNT(*) >= 2
      )
      SELECT raw, norm
      FROM (
        SELECT raw, norm, weight FROM seed
        UNION ALL
        SELECT raw, norm, weight FROM live
      )
      GROUP BY norm
      ORDER BY MAX(weight) DESC
      LIMIT 300`,
  )
    .bind(cueId)
    .all<{ raw: string; norm: string }>();

  let best: { raw: string; norm: string; dist: number } | null = null;
  for (const candidate of candidates.results) {
    const dist = damerauLevenshtein(inputNorm, candidate.norm);
    if (!best || dist < best.dist) {
      best = { raw: candidate.raw, norm: candidate.norm, dist };
    }
  }

  if (!best) return { raw: inputRaw, norm: inputNorm };

  const threshold = typoThreshold(inputNorm.length);
  const rel = best.dist / Math.max(inputNorm.length, best.norm.length, 1);
  if (best.dist <= threshold && rel <= 0.34) {
    return { raw: best.raw, norm: best.norm };
  }

  return { raw: inputRaw, norm: inputNorm };
}

/** Ruwe tellingen voor één response_norm (ook 1 live antwoord), los van merge-drempels. */
async function fetchCountsForNorm(
  db: D1Database,
  cueId: number,
  norm: string,
  fallbackRaw: string,
): Promise<{ word: string; count: number } | null> {
  const seed = await db
    .prepare(
      `SELECT response_raw, count FROM cue_aggregates WHERE cue_id = ?1 AND response_norm = ?2`,
    )
    .bind(cueId, norm)
    .first<{ response_raw: string; count: number }>();

  const live = await db
    .prepare(
      `SELECT COUNT(*) AS c, MIN(response_raw) AS raw FROM responses WHERE cue_id = ?1 AND response_norm = ?2`,
    )
    .bind(cueId, norm)
    .first<{ c: number; raw: string | null }>();

  const seedCount = seed?.count ?? 0;
  const liveCount = live?.c ?? 0;
  const total = seedCount + liveCount;
  if (total === 0) return null;

  const word = seed?.response_raw ?? live?.raw ?? fallbackRaw;
  return { word, count: total };
}

function normalizeResponse(input: string): string {
  const normalized = input
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .slice(0, MAX_RESPONSE_LENGTH);
  return BELGIAN_TO_NL[normalized] ?? normalized;
}

function normalizeRawVariant(input: string): string {
  const cleaned = sanitizeUserText(input);
  const trimmed = cleaned.trim();
  const normalized = normalizeResponse(trimmed);
  return BELGIAN_TO_NL[normalized] ?? trimmed;
}

async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(ip);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function applyRateLimit(ip: string, maxPerMinute: number): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const existing = RATE_MAP.get(ip);

  if (!existing || now - existing.windowStart > windowMs) {
    RATE_MAP.set(ip, { count: 1, windowStart: now });
    return true;
  }

  if (existing.count >= maxPerMinute) {
    return false;
  }

  existing.count += 1;
  RATE_MAP.set(ip, existing);
  return true;
}

async function selectRandomCues(
  db: D1Database,
  limit: number,
  bucket?: "easy" | "medium" | "hard",
  excludeIds: number[] = [],
): Promise<{ id: number; word: string }[]> {
  const filters: string[] = [];
  const binds: Array<string | number> = [];

  if (bucket) {
    filters.push("difficulty_bucket = ?1");
    binds.push(bucket);
  }

  if (excludeIds.length > 0) {
    const notIn = excludeIds.join(",");
    filters.push(`id NOT IN (${notIn})`);
  }

  const whereClause = filters.length > 0 ? `WHERE ${filters.join(" AND ")}` : "";
  const sql = `SELECT id, word FROM cues ${whereClause} ORDER BY RANDOM() LIMIT ?${binds.length + 1}`;
  const result = await db
    .prepare(sql)
    .bind(...binds, limit)
    .all<{ id: number; word: string }>();
  return result.results;
}

function findTopMatchRank(answerNorm: string, tops: { word: string }[]): number | null {
  if (!answerNorm || tops.length === 0) return null;
  const exactIndex = tops.findIndex(
    (t) => normalizeResponse(t.word) === answerNorm,
  );
  if (exactIndex >= 0) return exactIndex + 1;

  let bestIndex = -1;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (let i = 0; i < tops.length; i++) {
    const candidate = normalizeResponse(tops[i].word);
    const distance = damerauLevenshtein(answerNorm, candidate);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestIndex = i;
    }
  }
  if (bestIndex === -1) return null;
  const threshold = typoThreshold(answerNorm.length);
  const candidateWord = normalizeResponse(tops[bestIndex].word);
  const relativeDistance =
    bestDistance / Math.max(answerNorm.length, candidateWord.length, 1);
  if (bestDistance <= threshold && relativeDistance <= 0.34) {
    return bestIndex + 1;
  }
  return null;
}

async function fetchMergedTopWords(
  db: D1Database,
  cueId: number,
  liveWeight: number,
  minLive: number,
  minUnique: number,
): Promise<{ word: string }[]> {
  const mergedTop = await db
    .prepare(
      `WITH
        seed AS (
          SELECT response_norm, response_raw, count AS seed_count
          FROM cue_aggregates
          WHERE cue_id = ?1
        ),
        live AS (
          SELECT
            response_norm,
            MIN(response_raw) AS response_raw,
            COUNT(*) AS live_count,
            COUNT(DISTINCT user_id) AS unique_users
          FROM responses
          WHERE cue_id = ?1
          GROUP BY response_norm
        ),
        merged AS (
          SELECT
            response_norm,
            MAX(response_raw) AS word,
            SUM(seed_count) AS seed_count,
            SUM(live_count) AS live_count,
            MAX(unique_users) AS unique_users
          FROM (
            SELECT response_norm, response_raw, seed_count, 0 AS live_count, 0 AS unique_users
            FROM seed
            UNION ALL
            SELECT response_norm, response_raw, 0 AS seed_count, live_count, unique_users
            FROM live
          )
          GROUP BY response_norm
        )
       SELECT
         word,
         CAST(seed_count + live_count AS INTEGER) AS count,
         (seed_count + live_count * ?2) AS score
       FROM merged
       WHERE
         seed_count > 0
         OR (live_count >= ?3 AND unique_users >= ?4)
       ORDER BY score DESC, count DESC
       LIMIT 5`,
    )
    .bind(cueId, liveWeight, minLive, minUnique)
    .all<{ word: string; count: number; score: number }>();
  return mergedTop.results.map((row) => ({ word: row.word }));
}

/** Nr. 2 en 3 uit de merge-lijst (nr. 1 blijft geheim tot feedback). */
function rankTwoThreeHints(tops: { word: string }[]): string[] {
  return tops
    .slice(1, 3)
    .map((t) => t.word)
    .filter(Boolean);
}

async function pickHofCue(
  db: D1Database,
  excludeId: number | null,
): Promise<{ id: number; word: string } | null> {
  if (excludeId === null) {
    const r = await db
      .prepare(
        `SELECT c.id, c.word FROM cues c
         INNER JOIN cue_aggregates a ON a.cue_id = c.id
         GROUP BY c.id
         ORDER BY RANDOM() LIMIT 1`,
      )
      .first<{ id: number; word: string }>();
    return r ?? null;
  }
  const r = await db
    .prepare(
      `SELECT c.id, c.word FROM cues c
       INNER JOIN cue_aggregates a ON a.cue_id = c.id
       WHERE c.id != ?1
       GROUP BY c.id
       ORDER BY RANDOM() LIMIT 1`,
    )
    .bind(excludeId)
    .first<{ id: number; word: string }>();
  return r ?? null;
}

function normalizeUsername(raw: string): string {
  return sanitizeUserText(raw).replace(/\s+/g, " ").trim();
}

function isValidUsername(username: string): boolean {
  if (
    username.length < MIN_USERNAME_LENGTH ||
    username.length > MAX_USERNAME_LENGTH
  ) {
    return false;
  }
  return /^[\p{L}\p{N}_\-\s]+$/u.test(username);
}

async function upsertHofBestRun(
  db: D1Database,
  userId: string,
  runLength: number,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO streaks (user_id, current_streak, best_streak, hof_best_run, updated_at)
       VALUES (?1, 0, 0, ?2, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id) DO UPDATE SET
         hof_best_run = MAX(streaks.hof_best_run, excluded.hof_best_run),
         updated_at = CURRENT_TIMESTAMP`,
    )
    .bind(userId, runLength)
    .run();
}

export default {
  async fetch(request, env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return handleOptions(request, env);
    }

    const url = new URL(request.url);
    const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
    const limit = Number(env.RATE_LIMIT_PER_MINUTE ?? "120");
    const liveWeight = Number(env.LIVE_RESPONSE_WEIGHT ?? "1");
    const minLiveCountForNewResponse = Number(env.MIN_LIVE_COUNT_FOR_NEW_RESPONSE ?? "3");
    const minUniqueUsersForNewResponse = Number(env.MIN_UNIQUE_USERS_FOR_NEW_RESPONSE ?? "2");

    if (!applyRateLimit(ip, limit)) {
      return json(env, request, { error: "Rate limit exceeded" }, 429);
    }

    if (url.pathname === "/v1/game" && request.method === "GET") {
      const countRaw = Number(url.searchParams.get("count") ?? "4");
      const count = Number.isFinite(countRaw) ? Math.max(1, Math.min(countRaw, 18)) : 4;

      let rows: { id: number; word: string }[] = [];

      if (count === 4) {
        const plan =
          Math.random() < 0.6
            ? { easy: 3, hard: 1, medium: 0 }
            : { easy: 2, hard: 2, medium: 0 };
        const easyRows = await selectRandomCues(env.DB, plan.easy, "easy");
        rows.push(...easyRows);

        const hardRows = await selectRandomCues(
          env.DB,
          plan.hard,
          "hard",
          rows.map((row) => row.id),
        );
        rows.push(...hardRows);

        if (rows.length < 4) {
          const mediumRows = await selectRandomCues(
            env.DB,
            4 - rows.length,
            "medium",
            rows.map((row) => row.id),
          );
          rows.push(...mediumRows);
        }

        if (rows.length < 4) {
          const fallbackRows = await selectRandomCues(
            env.DB,
            4 - rows.length,
            undefined,
            rows.map((row) => row.id),
          );
          rows.push(...fallbackRows);
        }

        rows = rows.sort(() => Math.random() - 0.5).slice(0, 4);
      } else {
        rows = await selectRandomCues(env.DB, count);
      }

      return json(env, request, { cues: rows });
    }

    if (url.pathname === "/v1/aggregate" && request.method === "GET") {
      const cue = sanitizeUserText(url.searchParams.get("cue") ?? "");
      if (!cue) return json(env, request, { error: "cue is required" }, 400);
      if (cue.length > MAX_CUE_PARAM_LENGTH) {
        return json(env, request, { error: "Invalid input" }, 400);
      }

      const limitRaw = Number(url.searchParams.get("limit") ?? "5");
      const aggregateLimit = Math.min(
        MAX_AGGREGATE_LIMIT,
        Math.max(1, Number.isFinite(limitRaw) ? Math.floor(limitRaw) : 5),
      );

      const includeRawEarly = sanitizeUserText(url.searchParams.get("include") ?? "");
      if (includeRawEarly.length > MAX_RESPONSE_LENGTH) {
        return json(env, request, { error: "Invalid input" }, 400);
      }

      const cueRow = await env.DB.prepare("SELECT id, word FROM cues WHERE lower(word) = lower(?1)")
        .bind(cue)
        .first<{ id: number; word: string }>();

      if (!cueRow) return json(env, request, { cue, top: [] });

      const mergedTop = await env.DB.prepare(
        `WITH
          seed AS (
            SELECT response_norm, response_raw, count AS seed_count
            FROM cue_aggregates
            WHERE cue_id = ?1
          ),
          live AS (
            SELECT
              response_norm,
              MIN(response_raw) AS response_raw,
              COUNT(*) AS live_count,
              COUNT(DISTINCT user_id) AS unique_users
            FROM responses
            WHERE cue_id = ?1
            GROUP BY response_norm
          ),
          merged AS (
            SELECT
              response_norm,
              MAX(response_raw) AS word,
              SUM(seed_count) AS seed_count,
              SUM(live_count) AS live_count,
              MAX(unique_users) AS unique_users
            FROM (
              SELECT response_norm, response_raw, seed_count, 0 AS live_count, 0 AS unique_users
              FROM seed
              UNION ALL
              SELECT response_norm, response_raw, 0 AS seed_count, live_count, unique_users
              FROM live
            )
            GROUP BY response_norm
          )
         SELECT
           word,
           CAST(seed_count + live_count AS INTEGER) AS count,
           (seed_count + live_count * ?2) AS score
         FROM merged
         WHERE
           seed_count > 0
           OR (live_count >= ?3 AND unique_users >= ?4)
         ORDER BY score DESC, count DESC
         LIMIT ?5`,
      )
        .bind(
          cueRow.id,
          liveWeight,
          minLiveCountForNewResponse,
          minUniqueUsersForNewResponse,
          aggregateLimit,
        )
        .all<{ word: string; count: number; score: number }>();

      let top = mergedTop.results.map((row) => ({
        word: row.word,
        count: row.count,
      }));

      if (includeRawEarly) {
        const responseRawInput = normalizeRawVariant(includeRawEarly);
        const responseNormInput = normalizeResponse(responseRawInput);
        if (responseNormInput) {
          const canon = await canonicalizeResponseForCue(
            env.DB,
            cueRow.id,
            responseRawInput,
            responseNormInput,
          );
          const already = top.some(
            (r) => normalizeResponse(r.word) === canon.norm,
          );
          if (!already) {
            const extra = await fetchCountsForNorm(
              env.DB,
              cueRow.id,
              canon.norm,
              canon.raw,
            );
            if (extra) {
              if (top.length >= aggregateLimit) {
                top = top.slice(0, -1);
              }
              top.push(extra);
              top.sort((a, b) => b.count - a.count);
            }
          }
        }
      }

      return json(env, request, {
        cue: cueRow.word,
        top,
      });
    }

    if (url.pathname === "/v1/leaderboard" && request.method === "GET") {
      const rows = await env.DB.prepare(
        `SELECT
           s.user_id,
           s.hof_best_run AS best_run,
           COALESCE(p.username, '') AS username
         FROM streaks s
         LEFT JOIN player_names p ON p.user_id = s.user_id
         WHERE s.hof_best_run > 0
         ORDER BY s.hof_best_run DESC, s.updated_at ASC
         LIMIT 50`,
      ).all<{ user_id: string; best_run: number; username: string }>();

      return json(env, request, { entries: rows.results });
    }

    if (url.pathname === "/v1/profile" && request.method === "GET") {
      const userId = sanitizeUserText(url.searchParams.get("user_id") ?? "");
      if (!userId || !isValidUuid(userId)) {
        return json(env, request, { error: "Invalid input" }, 400);
      }
      const row = await env.DB.prepare(
        "SELECT username FROM player_names WHERE user_id = ?1",
      )
        .bind(userId)
        .first<{ username: string }>();
      return json(env, request, { username: row?.username ?? null });
    }

    if (url.pathname === "/v1/profile" && request.method === "POST") {
      const body = await readJsonBody<{ user_id?: string; username?: string }>(
        request,
      );
      if (!body) return json(env, request, { error: "Invalid input" }, 400);
      const userId = (body.user_id ?? "").trim();
      const username = normalizeUsername(body.username ?? "");
      if (!userId || !isValidUuid(userId) || !isValidUsername(username)) {
        return json(env, request, { error: "Invalid input" }, 400);
      }
      try {
        await env.DB.prepare(
          `INSERT INTO player_names (user_id, username, updated_at)
           VALUES (?1, ?2, CURRENT_TIMESTAMP)
           ON CONFLICT(user_id) DO UPDATE SET
             username = excluded.username,
             updated_at = CURRENT_TIMESTAMP`,
        )
          .bind(userId, username)
          .run();
      } catch {
        return json(env, request, { error: "Username already taken" }, 409);
      }
      return json(env, request, { ok: true, username });
    }

    if (url.pathname === "/v1/hof/start" && request.method === "POST") {
      const body = await readJsonBody<{ user_id?: string }>(request);
      if (!body) return json(env, request, { error: "Invalid input" }, 400);
      const userId = (body.user_id ?? "").trim();
      if (!userId || !isValidUuid(userId)) {
        return json(env, request, { error: "Invalid input" }, 400);
      }

      await env.DB.prepare("DELETE FROM hof_sessions WHERE user_id = ?1")
        .bind(userId)
        .run();
      await env.DB.prepare(
        `DELETE FROM hof_sessions WHERE datetime(created_at) < datetime('now', '-3 hours')`,
      ).run();

      const cue = await pickHofCue(env.DB, null);
      if (!cue) {
        return json(env, request, { error: "No cues available" }, 500);
      }

      const sessionId = crypto.randomUUID();
      await env.DB.prepare(
        `INSERT INTO hof_sessions (id, user_id, pending_cue_id, run_length)
         VALUES (?1, ?2, ?3, 0)`,
      )
        .bind(sessionId, userId, cue.id)
        .run();

      return json(env, request, {
        session_id: sessionId,
        cue: cue.word,
        run_length: 0,
      });
    }

    if (url.pathname === "/v1/hof/answer" && request.method === "POST") {
      const body = await readJsonBody<{
        session_id?: string;
        user_id?: string;
        response?: string;
        timed_out?: boolean;
      }>(request);
      if (!body) return json(env, request, { error: "Invalid input" }, 400);
      const sessionId = (body.session_id ?? "").trim();
      const userId = (body.user_id ?? "").trim();
      const timedOut = body.timed_out === true;
      const responseRawInput = normalizeRawVariant(body.response ?? "");
      const responseNormInput = normalizeResponse(responseRawInput);

      if (!sessionId || !userId || !isValidUuid(userId)) {
        return json(env, request, { error: "Invalid input" }, 400);
      }

      const session = await env.DB.prepare(
        `SELECT id, user_id, pending_cue_id, run_length FROM hof_sessions WHERE id = ?1`,
      )
        .bind(sessionId)
        .first<{
          id: string;
          user_id: string;
          pending_cue_id: number;
          run_length: number;
        }>();

      if (!session || session.user_id !== userId) {
        return json(env, request, { error: "Invalid session" }, 400);
      }

      const cueRow = await env.DB.prepare(
        "SELECT id, word FROM cues WHERE id = ?1",
      )
        .bind(session.pending_cue_id)
        .first<{ id: number; word: string }>();

      if (!cueRow) {
        await env.DB.prepare("DELETE FROM hof_sessions WHERE id = ?1")
          .bind(sessionId)
          .run();
        return json(env, request, { error: "Invalid session" }, 400);
      }

      if (timedOut) {
        const tops = await fetchMergedTopWords(
          env.DB,
          cueRow.id,
          liveWeight,
          minLiveCountForNewResponse,
          minUniqueUsersForNewResponse,
        );
        if (tops.length === 0) {
          await env.DB.prepare("DELETE FROM hof_sessions WHERE id = ?1")
            .bind(sessionId)
            .run();
          return json(env, request, {
            ended: true,
            reason: "no_data",
            run_length: session.run_length,
            cue: cueRow.word,
          });
        }
        await upsertHofBestRun(env.DB, userId, session.run_length);
        await env.DB.prepare("DELETE FROM hof_sessions WHERE id = ?1")
          .bind(sessionId)
          .run();
        const expected = tops[0]?.word ?? "";
        return json(env, request, {
          ended: true,
          correct: false,
          run_length: session.run_length,
          cue: cueRow.word,
          expected,
          hints: rankTwoThreeHints(tops),
          reason: "timeout",
        });
      }

      if (
        !responseNormInput ||
        responseNormInput.length > MAX_RESPONSE_LENGTH
      ) {
        return json(env, request, { error: "Invalid input" }, 400);
      }

      const canonical = await canonicalizeResponseForCue(
        env.DB,
        cueRow.id,
        responseRawInput,
        responseNormInput,
      );

      const tops = await fetchMergedTopWords(
        env.DB,
        cueRow.id,
        liveWeight,
        minLiveCountForNewResponse,
        minUniqueUsersForNewResponse,
      );

      if (tops.length === 0) {
        await env.DB.prepare("DELETE FROM hof_sessions WHERE id = ?1")
          .bind(sessionId)
          .run();
        return json(env, request, {
          ended: true,
          reason: "no_data",
          run_length: session.run_length,
          cue: cueRow.word,
        });
      }

      const rank = findTopMatchRank(canonical.norm, tops);
      const ipHash = await hashIp(ip);

      await env.DB.prepare(
        `INSERT INTO responses (cue_id, response_raw, response_norm, user_id, ip_hash)
         VALUES (?1, ?2, ?3, ?4, ?5)`,
      )
        .bind(cueRow.id, canonical.raw, canonical.norm, userId, ipHash)
        .run();

      if (rank !== 1) {
        await upsertHofBestRun(env.DB, userId, session.run_length);
        await env.DB.prepare("DELETE FROM hof_sessions WHERE id = ?1")
          .bind(sessionId)
          .run();
        const expected = tops[0]?.word ?? "";
        return json(env, request, {
          ended: true,
          correct: false,
          run_length: session.run_length,
          cue: cueRow.word,
          expected,
          hints: rankTwoThreeHints(tops),
        });
      }

      const newRun = session.run_length + 1;
      let nextCue = await pickHofCue(env.DB, cueRow.id);
      if (!nextCue) nextCue = await pickHofCue(env.DB, null);
      if (!nextCue) {
        await upsertHofBestRun(env.DB, userId, newRun);
        await env.DB.prepare("DELETE FROM hof_sessions WHERE id = ?1")
          .bind(sessionId)
          .run();
        return json(env, request, {
          ended: true,
          correct: true,
          run_length: newRun,
          cue: cueRow.word,
          exhausted: true,
        });
      }

      await env.DB.prepare(
        `UPDATE hof_sessions SET pending_cue_id = ?1, run_length = ?2 WHERE id = ?3`,
      )
        .bind(nextCue.id, newRun, sessionId)
        .run();

      return json(env, request, {
        ended: false,
        correct: true,
        run_length: newRun,
        cue: nextCue.word,
      });
    }

    if (url.pathname === "/v1/response" && request.method === "POST") {
      const body = await readJsonBody<{
        cue?: string;
        response?: string;
        user_id?: string;
      }>(request);
      if (!body) return json(env, request, { error: "Invalid input" }, 400);

      const cue = sanitizeUserText(body.cue ?? "").trim();
      const responseRawInput = normalizeRawVariant(body.response ?? "");
      const userId = (body.user_id ?? "").trim();
      const responseNormInput = normalizeResponse(responseRawInput);

      if (
        !cue ||
        cue.length > MAX_CUE_PARAM_LENGTH ||
        !userId ||
        !isValidUuid(userId) ||
        !responseNormInput ||
        responseNormInput.length > MAX_RESPONSE_LENGTH
      ) {
        return json(env, request, { error: "Invalid input" }, 400);
      }

      const cueRow = await env.DB.prepare("SELECT id FROM cues WHERE word = ?1")
        .bind(cue)
        .first<{ id: number }>();
      if (!cueRow) return json(env, request, { error: "Unknown cue" }, 404);

      const existsToday = await env.DB.prepare(
        `SELECT id
         FROM responses
         WHERE cue_id = ?1
           AND user_id = ?2
           AND date(created_at) = date('now')
         LIMIT 1`,
      )
        .bind(cueRow.id, userId)
        .first<{ id: number }>();

      if (existsToday) {
        return json(env, request, { ok: true, deduped: true, autocorrected: false });
      }

      const canonical = await canonicalizeResponseForCue(
        env.DB,
        cueRow.id,
        responseRawInput,
        responseNormInput,
      );

      const ipHash = await hashIp(ip);
      await env.DB.prepare(
        `INSERT INTO responses (cue_id, response_raw, response_norm, user_id, ip_hash)
         VALUES (?1, ?2, ?3, ?4, ?5)`,
      )
        .bind(cueRow.id, canonical.raw, canonical.norm, userId, ipHash)
        .run();

      const autocorrected =
        canonical.norm !== responseNormInput || canonical.raw !== responseRawInput;
      return json(env, request, {
        ok: true,
        autocorrected,
        stored: {
          raw: canonical.raw,
          norm: canonical.norm,
        },
      });
    }

    if (url.pathname === "/v1/streak/update" && request.method === "POST") {
      const body = await readJsonBody<{ user_id?: string; matches?: boolean[] }>(request);
      if (!body) return json(env, request, { error: "Invalid input" }, 400);
      const userId = (body.user_id ?? "").trim();
      const matches = body.matches ?? [];
      if (!userId || !isValidUuid(userId) || !Array.isArray(matches)) {
        return json(env, request, { error: "Invalid input" }, 400);
      }
      if (matches.length > MAX_MATCHES_ARRAY) {
        return json(env, request, { error: "Invalid input" }, 400);
      }
      for (const match of matches) {
        if (typeof match !== "boolean") {
          return json(env, request, { error: "Invalid input" }, 400);
        }
      }

      const existing = await env.DB.prepare(
        "SELECT current_streak, best_streak FROM streaks WHERE user_id = ?1",
      )
        .bind(userId)
        .first<{ current_streak: number; best_streak: number }>();

      let current = existing?.current_streak ?? 0;
      let best = existing?.best_streak ?? 0;

      for (const match of matches) {
        if (match) {
          current += 1;
          if (current > best) best = current;
        } else {
          current = 0;
        }
      }

      await env.DB.prepare(
        `INSERT INTO streaks (user_id, current_streak, best_streak, updated_at)
         VALUES (?1, ?2, ?3, CURRENT_TIMESTAMP)
         ON CONFLICT(user_id) DO UPDATE SET
           current_streak = excluded.current_streak,
           best_streak = excluded.best_streak,
           updated_at = CURRENT_TIMESTAMP`,
      )
        .bind(userId, current, best)
        .run();

      return json(env, request, { current_streak: current, best_streak: best });
    }

    return json(env, request, { error: "Not found" }, 404);
  },
} satisfies ExportedHandler<Env>;

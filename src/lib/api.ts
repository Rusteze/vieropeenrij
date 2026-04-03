import {
  aggregateResponseSchema,
  gameResponseSchema,
  hofAnswerResponseSchema,
  hofStartResponseSchema,
  leaderboardResponseSchema,
  parseApiJson,
  postResponseOkSchema,
  profileGetSchema,
  profileSaveSchema,
  streakStateSchema,
} from "@/lib/api-schemas";
import type {
  AggregateResponse,
  GameResponse,
  HofAnswerResponse,
  HofStartResponse,
  LeaderboardEntry,
  ResponsePayload,
  StreakState,
  StreakUpdatePayload,
} from "@/lib/types";
import type { z } from "zod";

let apiBaseCache: string | null = null;

/** Basis-URL van de Worker; in productie verplicht via NEXT_PUBLIC_API_BASE_URL. */
function getApiBaseUrl(): string {
  if (apiBaseCache !== null) {
    return apiBaseCache;
  }
  const fromEnv = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (fromEnv) {
    apiBaseCache = fromEnv.replace(/\/$/, "");
    return apiBaseCache;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "NEXT_PUBLIC_API_BASE_URL ontbreekt. Zet de Worker-URL in je deployment (zie .env.example).",
    );
  }
  apiBaseCache = "http://127.0.0.1:8787";
  return apiBaseCache;
}

async function requestJson<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${path} (${response.status})`);
  }

  const raw: unknown = await response.json();
  return parseApiJson(path, schema, raw);
}

export async function fetchGame(count = 4): Promise<GameResponse> {
  return requestJson(`/v1/game?count=${count}`, gameResponseSchema);
}

export async function postResponse(payload: ResponsePayload): Promise<void> {
  await requestJson("/v1/response", postResponseOkSchema, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchAggregate(
  cue: string,
  options?: { limit?: number; include?: string },
): Promise<AggregateResponse> {
  const params = new URLSearchParams();
  params.set("cue", cue);
  if (options?.limit !== undefined) {
    params.set("limit", String(options.limit));
  }
  if (options?.include) {
    params.set("include", options.include);
  }
  return requestJson(`/v1/aggregate?${params.toString()}`, aggregateResponseSchema);
}

export async function updateStreak(
  payload: StreakUpdatePayload,
): Promise<StreakState> {
  return requestJson("/v1/streak/update", streakStateSchema, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchLeaderboard(): Promise<{ entries: LeaderboardEntry[] }> {
  return requestJson("/v1/leaderboard", leaderboardResponseSchema);
}

export async function fetchProfile(
  userId: string,
): Promise<{ username: string | null }> {
  const q = encodeURIComponent(userId);
  return requestJson(`/v1/profile?user_id=${q}`, profileGetSchema);
}

export async function saveProfile(
  userId: string,
  username: string,
): Promise<{ ok: true; username: string }> {
  const response = await fetch(`${getApiBaseUrl()}/v1/profile`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ user_id: userId, username }),
    cache: "no-store",
  });
  if (response.status === 409) {
    throw new Error("Deze naam is al bezet. Kies een andere.");
  }
  if (!response.ok) {
    throw new Error(`API request failed: /v1/profile (${response.status})`);
  }
  const raw: unknown = await response.json();
  return parseApiJson("/v1/profile", profileSaveSchema, raw);
}

export async function hofStart(userId: string): Promise<HofStartResponse> {
  return requestJson("/v1/hof/start", hofStartResponseSchema, {
    method: "POST",
    body: JSON.stringify({ user_id: userId }),
  });
}

export async function hofAnswer(payload: {
  session_id: string;
  user_id: string;
  response?: string;
  timed_out?: boolean;
}): Promise<HofAnswerResponse> {
  return requestJson("/v1/hof/answer", hofAnswerResponseSchema, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

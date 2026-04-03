import type { StreakState } from "@/lib/types";

export type GameAnswer = {
  cue: string;
  response: string;
};

export type ResultSession = {
  mode: "singleplayer";
  answers: GameAnswer[];
  streak?: StreakState;
  playedAt: string;
};

const RESULT_SESSION_KEY = "vier-op-een-rij-last-result";

export function saveResultSession(session: ResultSession): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(RESULT_SESSION_KEY, JSON.stringify(session));
}

export function readResultSession(): ResultSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(RESULT_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ResultSession;
  } catch {
    return null;
  }
}

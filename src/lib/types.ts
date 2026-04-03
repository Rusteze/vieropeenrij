export type Cue = {
  id: number;
  word: string;
};

export type AggregateRow = {
  word: string;
  count: number;
};

export type GameResponse = {
  cues: Cue[];
};

export type AggregateResponse = {
  cue: string;
  top: AggregateRow[];
};

export type ResponsePayload = {
  cue: string;
  response: string;
  user_id: string;
};

export type LeaderboardEntry = {
  user_id: string;
  best_run: number;
  username: string;
};

export type StreakState = {
  current_streak: number;
  best_streak: number;
};

export type StreakUpdatePayload = {
  user_id: string;
  matches: boolean[];
};

export type HofStartResponse = {
  session_id: string;
  cue: string;
  run_length: number;
};

export type HofAnswerResponse =
  | {
      ended: false;
      correct: true;
      run_length: number;
      cue: string;
    }
  | {
      ended: true;
      correct: false;
      run_length: number;
      cue: string;
      /** Sterkste associatie (nr. 1) — dit had je moeten hebben. */
      expected: string;
      hints?: string[];
      /** Geen antwoord binnen de tijdslimiet (geen response opgeslagen). */
      reason?: "timeout";
    }
  | {
      ended: true;
      correct: true;
      run_length: number;
      cue: string;
      exhausted: true;
    }
  | {
      ended: true;
      reason: "no_data";
      run_length: number;
      cue: string;
    };

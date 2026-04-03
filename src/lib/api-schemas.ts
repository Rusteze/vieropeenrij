import { z } from "zod";

const cueSchema = z.object({
  id: z.number(),
  word: z.string(),
});

const aggregateRowSchema = z.object({
  word: z.string(),
  count: z.number(),
});

export const gameResponseSchema = z.object({
  cues: z.array(cueSchema),
});

export const aggregateResponseSchema = z.object({
  cue: z.string(),
  top: z.array(aggregateRowSchema),
});

export const streakStateSchema = z.object({
  current_streak: z.number(),
  best_streak: z.number(),
});

export const leaderboardEntrySchema = z.object({
  user_id: z.string(),
  best_run: z.number(),
  username: z.string(),
});

export const leaderboardResponseSchema = z.object({
  entries: z.array(leaderboardEntrySchema),
});

export const profileGetSchema = z.object({
  username: z.string().nullable(),
});

export const profileSaveSchema = z.object({
  ok: z.literal(true),
  username: z.string(),
});

export const postResponseOkSchema = z
  .object({
    ok: z.literal(true),
  })
  .passthrough();

export const hofStartResponseSchema = z.object({
  session_id: z.string(),
  cue: z.string(),
  run_length: z.number(),
});

export const hofAnswerResponseSchema = z.union([
  z.object({
    ended: z.literal(false),
    correct: z.literal(true),
    run_length: z.number(),
    cue: z.string(),
  }),
  z.object({
    ended: z.literal(true),
    correct: z.literal(false),
    run_length: z.number(),
    cue: z.string(),
    expected: z.string(),
    hints: z.array(z.string()).optional(),
    reason: z.literal("timeout").optional(),
  }),
  z.object({
    ended: z.literal(true),
    correct: z.literal(true),
    run_length: z.number(),
    cue: z.string(),
    exhausted: z.literal(true),
  }),
  z.object({
    ended: z.literal(true),
    reason: z.literal("no_data"),
    run_length: z.number(),
    cue: z.string(),
  }),
]);

function formatZodIssues(path: string, error: z.ZodError): string {
  const issues = error.issues
    .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("; ");
  return `API response invalid: ${path} — ${issues}`;
}

export function parseApiJson<T>(
  path: string,
  schema: z.ZodType<T>,
  data: unknown,
): T {
  const result = schema.safeParse(data);
  if (result.success) {
    return result.data;
  }
  const message = formatZodIssues(path, result.error);
  if (process.env.NODE_ENV === "development") {
    console.error(message, data);
  }
  throw new Error(message);
}

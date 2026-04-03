"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { hofAnswer, hofStart } from "@/lib/api";
import type { HofAnswerResponse } from "@/lib/types";
import { isValidResponse } from "@/lib/text";
import { getOrCreateUserId } from "@/lib/user";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/page-container";

const ROUND_MS = 60_000;

function formatRemaining(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, "0")}`;
}

type FinishedState =
  | {
      kind: "wrong";
      run: number;
      cue: string;
      expected: string;
      hints?: string[];
      yourAnswer: string;
      reason?: "timeout";
    }
  | { kind: "exhausted"; run: number; lastCue: string }
  | { kind: "no_data"; run: number; cue: string };

export default function HofPlayPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [cue, setCue] = useState<string | null>(null);
  const [runLength, setRunLength] = useState(0);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [finished, setFinished] = useState<FinishedState | null>(null);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const timeoutSentRef = useRef(false);
  const endedRef = useRef(false);

  useEffect(() => {
    queueMicrotask(() => {
      setUserId(getOrCreateUserId());
    });
  }, []);

  useEffect(() => {
    if (!userId) return;
    hofStart(userId)
      .then((r) => {
        endedRef.current = false;
        setSessionId(r.session_id);
        setCue(r.cue);
        setRunLength(r.run_length);
        setLoading(false);
      })
      .catch(() => {
        setError("Kon Hall of Fame niet starten.");
        setLoading(false);
      });
  }, [userId]);

  useEffect(() => {
    if (!cue || !sessionId || finished) {
      setDeadline(null);
      return;
    }
    timeoutSentRef.current = false;
    setDeadline(Date.now() + ROUND_MS);
  }, [cue, sessionId, finished]);

  useEffect(() => {
    if (!deadline || finished) return;
    const id = setInterval(() => setTick((t) => t + 1), 100);
    return () => clearInterval(id);
  }, [deadline, finished]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [cue]);

  const remaining =
    !deadline || finished
      ? 0
      : Math.max(0, deadline - Date.now() + tick * 0);
  const timePct =
    deadline && !finished ? (remaining / ROUND_MS) * 100 : 100;

  const applyResponse = useCallback((res: HofAnswerResponse, attempt: string) => {
    if (res.ended) {
      if ("reason" in res && res.reason === "no_data") {
        setFinished({
          kind: "no_data",
          run: res.run_length,
          cue: res.cue,
        });
        setCue(null);
        setSessionId(null);
        return;
      }
      if ("exhausted" in res && res.exhausted) {
        setFinished({
          kind: "exhausted",
          run: res.run_length,
          lastCue: res.cue,
        });
        setCue(null);
        setSessionId(null);
        return;
      }
      if ("expected" in res) {
        const isTimeout =
          "reason" in res && res.reason === "timeout";
        setFinished({
          kind: "wrong",
          run: res.run_length,
          cue: res.cue,
          expected: res.expected,
          hints: res.hints,
          yourAnswer: attempt,
          reason: isTimeout ? "timeout" : undefined,
        });
        setCue(null);
        setSessionId(null);
      }
    } else {
      endedRef.current = false;
      setCue(res.cue);
      setRunLength(res.run_length);
    }
  }, []);

  const runTimeout = useCallback(async () => {
    if (!userId || !sessionId || !cue) return;
    endedRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const res = await hofAnswer({
        session_id: sessionId,
        user_id: userId,
        timed_out: true,
      });
      applyResponse(res, "");
    } catch {
      endedRef.current = false;
      setError("Time-out kon niet worden verwerkt.");
    } finally {
      setSubmitting(false);
    }
  }, [userId, sessionId, cue, applyResponse]);

  useEffect(() => {
    if (!deadline || finished || submitting || !sessionId || !cue || !userId) {
      return;
    }
    if (Date.now() < deadline) return;
    if (timeoutSentRef.current) return;
    timeoutSentRef.current = true;
    void runTimeout();
  }, [tick, deadline, finished, submitting, sessionId, cue, userId, runTimeout]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId || !sessionId || !cue || submitting || endedRef.current) return;
    if (!isValidResponse(value)) return;
    const attempt = value.trim();
    endedRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const res = await hofAnswer({
        session_id: sessionId,
        user_id: userId,
        response: attempt,
      });
      setValue("");
      applyResponse(res, attempt);
    } catch {
      endedRef.current = false;
      setError("Antwoord kon niet worden verwerkt.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <PageContainer className="flex items-center">
        <Card className="w-full border-0 bg-card/95 shadow-xl">
          <CardContent className="pt-6">Laden…</CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (error && !sessionId && !finished) {
    return (
      <PageContainer className="flex items-center">
        <Card className="w-full border-0 bg-card/95 shadow-xl">
          <CardContent className="pt-6">{error}</CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (finished) {
    return (
      <PageContainer className="flex flex-col gap-4">
        <Card className="w-full border-0 bg-card/95 shadow-xl backdrop-blur-sm">
          <CardContent className="space-y-4 pt-6 pb-6">
            {finished.kind === "wrong" ? (
              <>
                <p className="text-center text-sm font-semibold text-destructive">
                  {finished.reason === "timeout" ? "Tijd op" : "Niet de sterkste associatie"}
                </p>
                <p className="text-center text-sm text-muted-foreground">
                  Woord <span className="font-semibold text-foreground">{finished.cue}</span>
                </p>
                <div className="rounded-2xl border border-border bg-muted/40 px-4 py-4 text-center">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Nr. 1 had moeten zijn
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
                    {finished.expected || "—"}
                  </p>
                </div>
                {finished.reason === "timeout" ? (
                  <p className="text-center text-sm text-muted-foreground">
                    Je gaf geen antwoord binnen één minuut.
                  </p>
                ) : (
                  <p className="text-center text-sm text-muted-foreground">
                    Jij gaf:{" "}
                    <span className="line-through decoration-destructive/80">
                      {finished.yourAnswer || "—"}
                    </span>
                  </p>
                )}
                {finished.hints && finished.hints.length > 0 ? (
                  <p className="text-center text-xs text-muted-foreground">
                    Nr. 2 &amp; 3 waren:{" "}
                    <span className="text-foreground/80">{finished.hints.join(" · ")}</span>
                  </p>
                ) : null}
                <p className="text-center text-sm text-muted-foreground">
                  Score deze run:{" "}
                  <strong className="text-primary">{finished.run}</strong> goed op rij
                </p>
              </>
            ) : finished.kind === "exhausted" ? (
              <>
                <p className="text-center text-sm font-semibold text-primary">
                  Je hebt de volledige pool uitgespeeld
                </p>
                <p className="text-center text-muted-foreground">
                  Je hebt <strong className="text-foreground">{finished.run}</strong> woorden op
                  rij de topassociatie geraakt — geen volgend woord meer in de pool.
                </p>
                <p className="text-center text-xs text-muted-foreground">
                  Laatste woord: <strong className="text-foreground">{finished.lastCue}</strong>
                </p>
              </>
            ) : (
              <>
                <p className="text-center text-sm font-semibold text-amber-600 dark:text-amber-500">
                  Geen data
                </p>
                <p className="text-center text-sm text-muted-foreground">
                  Geen associatiedata voor <strong>{finished.cue}</strong>. Score blijft{" "}
                  <strong className="text-primary">{finished.run}</strong>.
                </p>
              </>
            )}
          </CardContent>
        </Card>
        <div className="grid gap-2 sm:grid-cols-2">
          <Link href="/hall-of-fame" className={buttonVariants()}>
            Naar Hall of Fame
          </Link>
          <Link href="/hall-of-fame/play" className={buttonVariants({ variant: "outline" })}>
            Opnieuw spelen
          </Link>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="flex flex-col justify-center gap-3">
      <div className="space-y-1 text-center">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Hall of Fame — ronde
        </p>
        <p className="text-xs text-muted-foreground">
          Dit is het spel voor het klassement — niet de 4-woorden-singleplayer.
        </p>
      </div>
      <Card className="w-full border-0 bg-card/95 shadow-xl backdrop-blur-sm">
        <CardHeader className="space-y-3">
          <CardTitle className="flex items-center justify-between text-base">
            <span className="font-semibold">Zo lang mogelijk nr. 1</span>
            <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
              Serie ×{runLength}
            </span>
          </CardTitle>
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Tijd</span>
              <span className="tabular-nums">{formatRemaining(remaining)}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-100 ease-linear"
                style={{ width: `${timePct}%` }}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={submit} className="space-y-5">
            <div className="flex min-h-36 items-center justify-center py-2 sm:min-h-40 sm:py-3">
              <AnimatePresence mode="wait">
                {cue ? (
                  <motion.p
                    key={cue}
                    initial={{ opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="text-center text-4xl leading-tight font-black tracking-tight sm:text-5xl"
                  >
                    {cue}
                  </motion.p>
                ) : null}
              </AnimatePresence>
            </div>
            <div className="sticky bottom-2 z-10 rounded-2xl border border-border/50 bg-card/95 p-2 shadow-lg backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
              <Input
                ref={inputRef}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Typ je sterkste associatie…"
                maxLength={50}
                autoComplete="off"
                disabled={submitting}
                className="h-12 rounded-xl border-2 bg-background text-base"
              />
            </div>
            <p className="text-center text-xs text-muted-foreground">
              Enter om te bevestigen · binnen 1 minuut · één fout = einde
              {submitting ? " (even geduld…)" : ""}
            </p>
            {error ? (
              <p className="text-center text-sm text-destructive">{error}</p>
            ) : null}
          </form>
        </CardContent>
      </Card>
      <Link href="/hall-of-fame" className={buttonVariants({ variant: "outline", className: "w-full" })}>
        Stoppen
      </Link>
    </PageContainer>
  );
}

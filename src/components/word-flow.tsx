"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isValidResponse } from "@/lib/text";

const FEEDBACK_PREF_KEY = "vier-op-een-rij-feedback-enabled";

type Props = {
  title: string;
  cues: string[];
  onSubmitWord: (cue: string, response: string) => Promise<void> | void;
  onDone: (answers: { cue: string; response: string }[]) => void;
  className?: string;
  perWordFeedback?: boolean;
  evaluateWord?: (
    cue: string,
    response: string,
  ) => Promise<{ isCorrect: boolean; topAnswer?: string }> | { isCorrect: boolean; topAnswer?: string };
};

export function WordFlow({
  title,
  cues,
  onSubmitWord,
  onDone,
  className,
  perWordFeedback = false,
  evaluateWord,
}: Props) {
  const [index, setIndex] = useState(0);
  const [value, setValue] = useState("");
  const [answers, setAnswers] = useState<{ cue: string; response: string }[]>([]);
  const [isPending, startTransition] = useTransition();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [roundFeedback, setRoundFeedback] = useState<{
    isCorrect: boolean;
    answer: string;
    topAnswer?: string;
  } | null>(null);
  const [feedbackEnabled, setFeedbackEnabled] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.localStorage.getItem(FEEDBACK_PREF_KEY) !== "0";
  });
  const inputRef = useRef<HTMLInputElement>(null);

  const total = cues.length;
  const cue = cues[index];
  const progressLabel = useMemo(() => `${index + 1}/${total}`, [index, total]);
  const progressPercent = useMemo(
    () => Math.round(((index + 1) / Math.max(total, 1)) * 100),
    [index, total],
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, [index]);

  const playFeedback = () => {
    if (!feedbackEnabled) return;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(14);
    }
    try {
      const audioContext = new window.AudioContext();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = 560;
      gain.gain.value = 0.02;
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + 0.04);
    } catch {
      // Silent fallback on unsupported browsers.
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isSubmitting) return;
    if (!cue) return;
    if (!isValidResponse(value)) return;

    setIsSubmitting(true);
    const response = value.trim();
    const nextAnswers = [...answers, { cue, response }];

    // Immediate next-cue transition to match game design.
    setAnswers(nextAnswers);
    setValue("");
    playFeedback();

    startTransition(() => {
      void onSubmitWord(cue, response);
    });

    if (perWordFeedback && evaluateWord) {
      const feedback = await evaluateWord(cue, response);
      setRoundFeedback({
        isCorrect: feedback.isCorrect,
        answer: response,
        topAnswer: feedback.topAnswer,
      });
      await new Promise((resolve) => setTimeout(resolve, 900));
      setRoundFeedback(null);
    }

    if (index + 1 >= total) {
      onDone(nextAnswers);
      setIsSubmitting(false);
      return;
    }

    setIndex((prev) => prev + 1);
    setIsSubmitting(false);
  };

  return (
    <Card className={`w-full border-0 bg-card/95 shadow-xl backdrop-blur-sm ${className ?? ""}`}>
      <CardHeader className="space-y-3">
        <CardTitle className="flex items-center justify-between text-base">
          <span className="font-semibold">{title}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-full border border-border px-2 py-1 text-[11px] text-muted-foreground hover:bg-muted"
              onClick={() => {
                const next = !feedbackEnabled;
                setFeedbackEnabled(next);
                window.localStorage.setItem(FEEDBACK_PREF_KEY, next ? "1" : "0");
              }}
            >
              {feedbackEnabled ? "Geluid aan" : "Geluid uit"}
            </button>
            <span className="rounded-full bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
              {progressLabel}
            </span>
          </div>
        </CardTitle>
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={submit} className="space-y-5">
          <div className="flex min-h-36 items-center justify-center py-2 sm:min-h-40 sm:py-3">
            <AnimatePresence mode="wait">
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
            </AnimatePresence>
          </div>
          {roundFeedback ? (
            <div
              className={`rounded-2xl px-4 py-3 text-center ${
                roundFeedback.isCorrect ? "bg-green-500/15" : "bg-destructive/15"
              }`}
            >
              <p className="font-semibold">
                {roundFeedback.isCorrect ? "Goed!" : "Niet goed"}
              </p>
              {!roundFeedback.isCorrect && roundFeedback.topAnswer ? (
                <p className="text-sm text-muted-foreground">
                  Top antwoord: <strong>{roundFeedback.topAnswer}</strong>
                </p>
              ) : null}
            </div>
          ) : (
            <>
              <div className="sticky bottom-2 z-10 rounded-2xl border border-border/50 bg-card/95 p-2 shadow-lg backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0 sm:shadow-none">
                <Input
                  ref={inputRef}
                  value={value}
                  onChange={(event) => setValue(event.target.value)}
                  placeholder="Typ je associatie…"
                  maxLength={50}
                  autoComplete="off"
                  disabled={isSubmitting}
                  className="h-12 rounded-xl border-2 bg-background text-base"
                />
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Druk op Enter om door te gaan
                {isPending || isSubmitting ? " (opslaan…)" : ""}
              </p>
            </>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

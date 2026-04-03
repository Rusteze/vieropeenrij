"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WordFlow } from "@/components/word-flow";
import { fetchAggregate, fetchGame, postResponse } from "@/lib/api";
import { saveResultSession } from "@/lib/session";
import { getOrCreateUserId } from "@/lib/user";
import { Card, CardContent } from "@/components/ui/card";
import { PageContainer } from "@/components/page-container";
import { findTopMatch } from "@/lib/matching";

export default function GamePage() {
  const [cues, setCues] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"classic" | "arcade">(() => {
    if (typeof window === "undefined") return "classic";
    const stored = window.localStorage.getItem("vier-op-een-rij-mode");
    return stored === "arcade" ? "arcade" : "classic";
  });
  const router = useRouter();
  const userId = typeof window !== "undefined" ? getOrCreateUserId() : "server";

  useEffect(() => {
    fetchGame(4)
      .then((data) => setCues(data.cues.map((cue) => cue.word)))
      .catch(() => setError("Kon geen spel laden. Probeer opnieuw."));
  }, []);

  if (error) {
    return (
      <PageContainer className="flex items-center">
        <Card className="w-full border-0 bg-card/95 shadow-xl">
          <CardContent className="pt-6">{error}</CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (cues.length === 0) {
    return (
      <PageContainer className="flex items-center">
        <Card className="w-full border-0 bg-card/95 shadow-xl">
          <CardContent className="pt-6">Spel laden…</CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="flex flex-col justify-center gap-3">
      <div className="space-y-1 text-center">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Singleplayer · 4 woorden
        </p>
        <p className="text-xs text-muted-foreground">
          Telt niet mee voor het Hall of Fame-klassement — daarvoor is de aparte Hall of Fame-run.
        </p>
      </div>
      <div className="mx-auto grid w-full max-w-sm grid-cols-2 gap-2 rounded-xl bg-muted p-1">
        <button
          type="button"
          onClick={() => {
            setMode("classic");
            window.localStorage.setItem("vier-op-een-rij-mode", "classic");
          }}
          className={`rounded-lg px-3 py-2 text-sm ${
            mode === "classic" ? "bg-card shadow-sm" : "text-muted-foreground"
          }`}
        >
          Standaard
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("arcade");
            window.localStorage.setItem("vier-op-een-rij-mode", "arcade");
          }}
          className={`rounded-lg px-3 py-2 text-sm ${
            mode === "arcade" ? "bg-card shadow-sm" : "text-muted-foreground"
          }`}
        >
          Met feedback
        </button>
      </div>
      <WordFlow
        title="Vier woorden, een streak"
        cues={cues}
        perWordFeedback={mode === "arcade"}
        evaluateWord={async (cue, response) => {
          const aggregate = await fetchAggregate(cue);
          const match = findTopMatch(response, aggregate.top);
          return {
            isCorrect: match.rank === 1,
            topAnswer: aggregate.top?.[0]?.word,
          };
        }}
        onSubmitWord={async (cue, response) => {
          await postResponse({ cue, response, user_id: userId });
        }}
        onDone={(answers) => {
          saveResultSession({
            mode: "singleplayer",
            answers,
            playedAt: new Date().toISOString(),
          });
          router.push("/result");
        }}
      />
    </PageContainer>
  );
}

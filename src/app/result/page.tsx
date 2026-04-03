"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Trophy, Check, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchAggregate, updateStreak } from "@/lib/api";
import { ConfettiBurst } from "@/components/confetti-burst";
import { PageContainer } from "@/components/page-container";
import { readResultSession } from "@/lib/session";
import { findTopMatch } from "@/lib/matching";
import { getOrCreateUserId } from "@/lib/user";
import type { AggregateResponse, StreakState } from "@/lib/types";

export default function ResultPage() {
  const [aggregates, setAggregates] = useState<Record<string, AggregateResponse>>({});
  const [streak, setStreak] = useState<StreakState | null>(null);
  const session = useMemo(() => readResultSession(), []);
  const [loading, setLoading] = useState(Boolean(session));

  useEffect(() => {
    if (!session) return;

    const run = async () => {
      const entries = await Promise.all(
        session.answers.map(async (answer) => {
          const aggregate = await fetchAggregate(answer.cue);
          return [answer.cue, aggregate] as const;
        }),
      );

      const aggregateMap = Object.fromEntries(entries);
      setAggregates(aggregateMap);

      const matches = session.answers.map((answer) => {
        const top = aggregateMap[answer.cue]?.top ?? [];
        const match = findTopMatch(answer.response, top);
        return match.rank === 1;
      });

      const updated = await updateStreak({
        user_id: getOrCreateUserId(),
        matches,
      });

      setStreak(updated);
      setLoading(false);
    };

    void run();
  }, [session]);

  if (!session) {
    return (
      <PageContainer className="flex items-center">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Geen resultaten</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">Speel eerst een ronde (singleplayer).</p>
            <Link href="/game" className={buttonVariants({ className: "w-full" })}>
              Naar het spel
            </Link>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (loading) {
    return (
      <PageContainer className="flex items-center">
        <Card className="w-full">
          <CardContent className="pt-6">Resultaten berekenen…</CardContent>
        </Card>
      </PageContainer>
    );
  }

  const rows = session.answers.map((answer) => {
    const top = aggregates[answer.cue]?.top ?? [];
    const match = findTopMatch(answer.response, top);
    const rank = match.rank;
    const isTop = rank === 1;

    return { answer, top, rank, isTop, isFuzzy: match.isFuzzy, matchedWord: match.matchedWord };
  });

  const score = rows.filter((row) => row.isTop).length;
  const scoreLabel =
    score === 4 ? "Perfect" : score >= 3 ? "Sterk" : score >= 2 ? "Netjes" : "Volgende keer beter";

  return (
    <PageContainer className="flex flex-col gap-4">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <Card className="relative border-0 bg-card/95 shadow-xl">
        {score === 4 ? <ConfettiBurst /> : null}
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/60">
                <Trophy size={20} />
              </div>
              <CardTitle className="font-heading text-2xl font-black">Resultaat: {score}/4</CardTitle>
            </div>
            <Badge>{scoreLabel}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Dit zijn <strong className="font-medium text-foreground">singleplayer</strong>-streaks na deze 4
            woorden. Het Hall of Fame-klassement gebruikt alleen de aparte Hall of Fame-run.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-primary/10 p-3">
              <p className="text-xs text-muted-foreground">Current streak</p>
              <p className="text-2xl font-bold">{streak?.current_streak ?? 0}</p>
            </div>
            <div className="rounded-xl bg-primary/10 p-3">
              <p className="text-xs text-muted-foreground">Best streak</p>
              <p className="text-2xl font-bold">{streak?.best_streak ?? 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>
      </motion.div>

      <p className="text-center text-xs text-muted-foreground">
        Klik op een woord om alle associaties als gekleurde ballen te zien — groter = vaker gegeven.
      </p>

      {rows.map((row) => (
        <motion.div
          key={row.answer.cue}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22 }}
        >
        <Card className="border-0 bg-card/95 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle className="text-lg">
                <Link
                  href={`/associaties/${encodeURIComponent(row.answer.cue)}?include=${encodeURIComponent(row.answer.response)}`}
                  className="rounded-md transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {row.answer.cue}
                </Link>
              </CardTitle>
              <Badge variant={row.rank ? "default" : "outline"}>
                {row.rank ? `Top ${row.rank}` : "Geen match"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${row.rank ? "bg-green-500/10" : "bg-destructive/10"}`}>
              {row.rank ? <Check size={16} className="text-green-600" /> : <X size={16} className="text-destructive" />}
              <p>
                Jouw antwoord: <strong>{row.answer.response}</strong>{" "}
                {row.rank ? `(positie ${row.rank})` : "(niet in top 5)"}
                {row.isFuzzy && row.matchedWord ? ` • gecorrigeerd naar "${row.matchedWord}"` : ""}
              </p>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Associatie</TableHead>
                  <TableHead className="text-right">Aantal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {row.top.map((item) => (
                  <TableRow key={`${row.answer.cue}-${item.word}`}>
                    <TableCell>{item.word}</TableCell>
                    <TableCell className="text-right">{item.count}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        </motion.div>
      ))}

      <div className="grid gap-2 sm:grid-cols-2">
        <Link href="/game" className={buttonVariants()}>
          Nieuwe game
        </Link>
        <Link href="/hall-of-fame" className={buttonVariants({ variant: "outline" })}>
          Bekijk Hall of Fame
        </Link>
      </div>
    </PageContainer>
  );
}

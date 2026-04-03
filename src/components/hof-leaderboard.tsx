"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchLeaderboard } from "@/lib/api";
import type { LeaderboardEntry } from "@/lib/types";
import { buttonVariants } from "@/components/ui/button";

function GoldTrophyBadge({ className }: { className?: string }) {
  return (
    <div
      className={`relative flex items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 via-amber-400 to-amber-800 p-3 shadow-[0_8px_30px_-6px_rgba(245,158,11,0.55)] ring-2 ring-amber-200/70 ring-offset-2 ring-offset-background ${className ?? ""}`}
      aria-hidden
    >
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-amber-950/25 to-transparent" />
      <Trophy className="relative size-10 text-amber-950 drop-shadow-sm" strokeWidth={2} />
    </div>
  );
}

function RankMedal({ place }: { place: number }) {
  if (place === 1) {
    return (
      <span
        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-amber-800 shadow-md ring-2 ring-amber-300/60"
        title="1e plaats"
      >
        <Trophy className="size-4 text-amber-950" strokeWidth={2.5} aria-hidden />
      </span>
    );
  }
  if (place === 2) {
    return (
      <span
        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-slate-200 to-slate-500 text-xs font-bold text-slate-900 shadow-inner"
        title="2e plaats"
      >
        2
      </span>
    );
  }
  if (place === 3) {
    return (
      <span
        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-amber-800 via-amber-700 to-orange-950 text-xs font-bold text-amber-100 shadow-inner"
        title="3e plaats"
      >
        3
      </span>
    );
  }
  return <span className="text-muted-foreground tabular-nums">{place}</span>;
}

type Props = {
  /** Maximaal aantal rijen (na sortering). */
  maxRows?: number;
  className?: string;
  /** Toon link naar volledige Hall of Fame-pagina. */
  showViewAllLink?: boolean;
};

export function HofLeaderboard({
  maxRows,
  className,
  showViewAllLink = false,
}: Props) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    fetchLeaderboard()
      .then((data) => setEntries(data.entries))
      .catch(() => setEntries([]));
  }, []);

  const rows = maxRows !== undefined ? entries.slice(0, maxRows) : entries;

  return (
    <Card className={`border-0 bg-card/95 shadow-xl ${className ?? ""}`}>
      <CardHeader className="pb-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="relative shrink-0">
              <div className="absolute inset-0 scale-110 rounded-3xl bg-amber-400/30 blur-2xl" aria-hidden />
              <GoldTrophyBadge />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold tracking-tight sm:text-2xl">
                Hall of Fame
              </h2>
              <p className="text-sm text-muted-foreground">
                Alleen Hall of Fame-runs — singleplayer (4 woorden) staat hier niet op
              </p>
            </div>
          </div>
          {showViewAllLink ? (
            <Link
              href="/hall-of-fame"
              className={buttonVariants({ variant: "outline", size: "sm", className: "shrink-0" })}
            >
              Volledig klassement
            </Link>
          ) : null}
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">#</TableHead>
              <TableHead>Speler</TableHead>
              <TableHead className="text-right">Beste run</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((entry, index) => {
              const place = index + 1;
              const isTop = place === 1;
              return (
                <TableRow
                  key={entry.user_id}
                  className={
                    isTop
                      ? "border-amber-500/30 bg-gradient-to-r from-amber-500/12 via-amber-500/5 to-transparent"
                      : undefined
                  }
                >
                  <TableCell className="align-middle">
                    <RankMedal place={place} />
                  </TableCell>
                  <TableCell className="font-medium">
                    {entry.username?.trim()
                      ? entry.username
                      : `${entry.user_id.slice(0, 8)}…`}
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">
                    {entry.best_run}
                  </TableCell>
                </TableRow>
              );
            })}
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-muted-foreground">
                  Nog geen runs. Speel de{" "}
                  <Link
                    href="/hall-of-fame/play"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Hall of Fame-modus
                  </Link>
                  !
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

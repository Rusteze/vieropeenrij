"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { fetchProfile, saveProfile } from "@/lib/api";
import { HofLeaderboard } from "@/components/hof-leaderboard";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageContainer } from "@/components/page-container";
import { Input } from "@/components/ui/input";
import { getOrCreateUserId } from "@/lib/user";

export default function HallOfFamePage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSaved, setNameSaved] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      setUserId(getOrCreateUserId());
    });
  }, []);

  useEffect(() => {
    if (!userId) return;
    fetchProfile(userId)
      .then((data) => {
        if (data.username) setNameInput(data.username);
      })
      .catch(() => {});
  }, [userId]);

  const saveName = async () => {
    if (!userId) return;
    setNameError(null);
    setNameSaved(false);
    try {
      const r = await saveProfile(userId, nameInput.trim());
      setNameInput(r.username);
      setNameSaved(true);
    } catch (e) {
      setNameError(e instanceof Error ? e.message : "Opslaan mislukt.");
    }
  };

  return (
    <PageContainer className="flex flex-col gap-4">
      <Card className="border-0 bg-card/95 shadow-xl">
        <CardHeader>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Hall of Fame</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Dit is <strong className="font-medium text-foreground">niet</strong> de 4-woorden-singleplayer:
                hier speel je een aparte run — zo lang mogelijk achter elkaar de sterkste associatie (nr. 1).
                Eén fout of time-out stopt je run. Je singleplayer-partijen komen{" "}
                <strong className="font-medium text-foreground">niet</strong> in dit klassement.
              </p>
            </div>
            <Badge>Beste runs</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1">
              <label htmlFor="hof-name" className="text-sm font-medium">
                Jouw naam (uniek, voor het klassement)
              </label>
              <Input
                id="hof-name"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Bijv. TaalTitan"
                maxLength={24}
                autoComplete="off"
                className="max-w-md"
              />
            </div>
            <button
              type="button"
              className={buttonVariants()}
              onClick={() => void saveName()}
            >
              Opslaan
            </button>
          </div>
          {nameError ? <p className="text-sm text-destructive">{nameError}</p> : null}
          {nameSaved ? <p className="text-sm text-green-600 dark:text-green-400">Opgeslagen.</p> : null}
          <Link href="/hall-of-fame/play" className={buttonVariants({ className: "inline-flex w-full sm:w-auto" })}>
            Start Hall of Fame-run (klassement)
          </Link>
        </CardContent>
      </Card>

      <HofLeaderboard />
      <div className="grid gap-2 sm:grid-cols-2">
        <Link href="/hall-of-fame/play" className={buttonVariants()}>
          Hall of Fame spelen
        </Link>
        <Link href="/game" className={buttonVariants({ variant: "outline" })}>
          Singleplayer (geen klassement)
        </Link>
      </div>
    </PageContainer>
  );
}

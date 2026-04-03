"use client";

import { useEffect, useState } from "react";
import { WordFlow } from "@/components/word-flow";
import { fetchGame, postResponse } from "@/lib/api";
import { getOrCreateUserId } from "@/lib/user";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageContainer } from "@/components/page-container";

const introText = `Welkom! Help mee om inzicht te krijgen in hoe mensen woorden met elkaar verbinden.

Iedereen legt onbewust unieke verbanden tussen woorden. Door die associaties te verzamelen, ontstaat er een fascinerend beeld van hoe taal in ons hoofd werkt.

In deze korte sessie (ongeveer 5 minuten) krijg je een reeks woorden te zien. Bij elk woord vragen we je om de eerste associatie die in je opkomt — zonder er te lang over na te denken.

Er zijn geen goede of foute antwoorden. Juist jouw spontane reactie is waardevol.

Iedereen kan meedoen. Hoe meer mensen deelnemen, hoe beter we deze collectieve woordassociaties in kaart kunnen brengen.

Alvast bedankt voor je bijdrage!`;

export default function StudyPage() {
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [cues, setCues] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const userId = typeof window !== "undefined" ? getOrCreateUserId() : "server";

  useEffect(() => {
    if (!started) return;
    fetchGame(18)
      .then((data) => setCues(data.cues.map((cue) => cue.word)))
      .catch(() =>
        setError("Kon de oefenmodus niet laden. Probeer het opnieuw."),
      );
  }, [started]);

  if (!started) {
    return (
      <PageContainer className="flex items-center">
        <Card className="w-full border-0 bg-card/95 shadow-xl">
          <CardHeader>
            <CardTitle>Oefenmodus</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="whitespace-pre-line text-sm leading-6">{introText}</p>
            <button
              className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
              onClick={() => setStarted(true)}
              type="button"
            >
              Start oefensessie
            </button>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

  if (done) {
    return (
      <PageContainer className="flex items-center">
        <Card className="w-full border-0 bg-card/95 shadow-xl">
          <CardHeader>
            <CardTitle>Bedankt!</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p>Je bijdrage is opgeslagen.</p>
            <Link href="/" className={buttonVariants({ className: "w-full" })}>
              Terug naar home
            </Link>
          </CardContent>
        </Card>
      </PageContainer>
    );
  }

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
          <CardContent className="pt-6">Oefenmodus laden…</CardContent>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="flex items-center">
      <WordFlow
        title="Oefenmodus (18 woorden)"
        cues={cues}
        onSubmitWord={async (cue, response) => {
          await postResponse({ cue, response, user_id: userId });
        }}
        onDone={() => setDone(true)}
      />
    </PageContainer>
  );
}

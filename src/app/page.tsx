"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkles, Flame, Brain, Trophy, ArrowRight } from "lucide-react";
import { PageContainer } from "@/components/page-container";
import { HofLeaderboard } from "@/components/hof-leaderboard";

export default function Home() {
  return (
    <PageContainer className="flex flex-col justify-center gap-5 md:gap-7">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/15 via-card/95 to-cyan-400/10 p-5 shadow-2xl sm:p-8"
      >
        <motion.div
          className="absolute -top-12 -right-10 h-44 w-44 rounded-full bg-fuchsia-400/30 blur-3xl"
          animate={{ x: [0, -10, 0], y: [0, 8, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-cyan-400/25 blur-3xl"
          animate={{ x: [0, 12, 0], y: [0, -10, 0] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-1/3 left-1/2 h-24 w-24 rounded-full bg-amber-300/25 blur-2xl"
          animate={{ x: [0, 8, 0], y: [0, -6, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />

        <div className="relative grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-8">
          <div className="space-y-5">
            <Badge className="w-fit gap-1"><Sparkles size={12} /> Nederlands woordspel</Badge>
            <div className="space-y-2">
              <h1 className="font-heading text-5xl font-black tracking-tight sm:text-6xl">Vier-op-een-rij</h1>
              <p className="max-w-xl text-muted-foreground">
                Snel je eerste associatie per woord.{" "}
                <strong className="font-medium text-foreground">Singleplayer</strong> (4 woorden): eigen streak op
                je resultaat.{" "}
                <strong className="font-medium text-foreground">Hall of Fame</strong>: aparte run voor het
                klassement (zo lang mogelijk nr. 1) — niet hetzelfde als singleplayer.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <Link href="/game" className={buttonVariants({ className: "h-12 w-full text-base" })}>
                Singleplayer
              </Link>
              <Link
                href="/study"
                className={buttonVariants({ variant: "outline", className: "h-12 w-full text-base" })}
              >
                Oefenmodus
              </Link>
              <Link
                href="/hall-of-fame"
                className={buttonVariants({ variant: "secondary", className: "h-12 w-full text-base" })}
              >
                Hall of Fame
              </Link>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.12 }}
            className="rounded-2xl border border-primary/30 bg-card/90 p-4 shadow-xl"
          >
            <p className="mb-3 text-sm font-semibold text-primary">Speel direct mee</p>
            <div className="space-y-3">
              <div className="rounded-xl bg-primary/10 p-3 text-center">
                <p className="text-xs text-muted-foreground">Woord</p>
                <p className="font-heading text-3xl font-black">positief</p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-sm text-foreground">Jouw associatie: <strong>negatief</strong></p>
              </div>
              <Link
                href="/game"
                className={buttonVariants({ className: "h-11 w-full justify-between text-base" })}
              >
                Start ronde
                <ArrowRight size={16} />
              </Link>
            </div>
          </motion.div>
        </div>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.05 }}
        className="grid gap-3 md:grid-cols-3"
      >
        <Card className="border-0 bg-gradient-to-br from-card/95 to-primary/10 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg"><Brain size={18} /> Snel associëren</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            In singleplayer zie je 4 woorden en reageer je direct. Niet nadenken, gewoon typen en Enter — los
            van Hall of Fame.
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-card/95 to-orange-400/10 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg"><Flame size={18} /> Singleplayer-streak</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            In de 4-woordenronde telt elk correct topantwoord voor je streak op het resultaat — alleen in
            singleplayer, niet voor het Hall of Fame-klassement.
          </CardContent>
        </Card>
        <Card className="border-0 bg-gradient-to-br from-card/95 to-cyan-400/10 shadow-lg">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg"><Trophy size={18} /> Klim in de ranking</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground">
            Alleen scores uit de Hall of Fame-run (eindeloze ketting, één fout is einde) komen hier — niet je
            singleplayer-partijen.
          </CardContent>
        </Card>
      </motion.section>

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.1 }}
      >
        <HofLeaderboard maxRows={10} showViewAllLink />
      </motion.section>
    </PageContainer>
  );
}

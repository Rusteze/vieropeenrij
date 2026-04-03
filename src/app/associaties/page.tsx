import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/page-container";
import { AssociationWordSearch } from "@/components/association-word-search";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Associatiewolk | Vier-op-een-rij",
  description:
    "Zoek een woord en bekijk de meest gegeven associaties, weergegeven als gekleurde ballen.",
};

export default function AssociatiesIndexPage() {
  return (
    <PageContainer className="flex flex-col gap-6">
      <div className="space-y-2">
        <h1 className="font-heading text-3xl font-black tracking-tight sm:text-4xl">Associatiewolk</h1>
        <p className="max-w-2xl text-muted-foreground">
          Kies een woord uit het spel om te zien welke antwoorden het vaakst gegeven zijn. De grootte van
          elke bal geeft dat relatief weer (vaker genoemd = groter). Je kunt hier ook terecht vanuit de{" "}
          <Link href="/result" className="font-medium text-primary underline-offset-4 hover:underline">
            resultatenpagina
          </Link>{" "}
          na een ronde.
        </p>
      </div>

      <Card className="border-0 bg-card/95 shadow-lg">
        <CardHeader>
          <CardTitle className="text-lg">Zoek een woord</CardTitle>
        </CardHeader>
        <CardContent>
          <AssociationWordSearch idPrefix="associaties-index" />
        </CardContent>
      </Card>
    </PageContainer>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/page-container";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Cookies en lokale opslag | Vier-op-een-rij",
  description: "Uitleg over cookies en lokale opslag op Vier-op-een-rij.",
};

export default function CookiesPage() {
  return (
    <PageContainer className="max-w-3xl">
      <h1 className="font-heading text-3xl font-black tracking-tight">Cookies en lokale opslag</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Laatst bijgewerkt: {new Date().toLocaleDateString("nl-NL", { year: "numeric", month: "long", day: "numeric" })}
      </p>

      <Card className="mt-6 border-0 bg-card/95 shadow-lg">
        <CardContent className="space-y-5 pt-6 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Geen tracking-cookies nodig voor advertenties</h2>
            <p>
              Vier-op-een-rij gebruikt <strong className="text-foreground">geen</strong> cookies van derden
              voor gepersonaliseerde advertenties of marketingprofielen in de standaardopstelling van deze
              applicatie.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Lokale opslag (browser)</h2>
            <p>
              De volgende gegevens kunnen op je apparaat worden opgeslagen via{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-foreground">localStorage</code> (dit valt
              onder &quot;soortgelijke technieken&quot; in cookiemeldingen):
            </p>
            <ul className="list-inside list-disc space-y-1">
              <li>
                <strong className="text-foreground">vier-op-een-rij-user-id</strong> — een willekeurige
                identifier om jouw antwoorden technisch te koppelen zonder account. Zie ook{" "}
                <Link href="/privacy" className="text-primary underline-offset-4 hover:underline">
                  Privacy
                </Link>
                .
              </li>
              <li>
                <strong className="text-foreground">vier-op-een-rij-theme</strong> — je voorkeur voor een
                licht of donker kleurthema.
              </li>
              <li>
                <strong className="text-foreground">vier-op-een-rij-mode</strong> (indien gebruikt) —
                voorkeur voor standaard- of feedbackmodus in het spel.
              </li>
              <li>
                <strong className="text-foreground">vier-op-een-rij-feedback-enabled</strong> (indien
                gebruikt) — voorkeur voor geluid/feedback in study mode.
              </li>
            </ul>
            <p>
              Je kunt deze gegevens wissen via de instellingen van je browser (sitegegevens / lokale opslag
              legen). Dan kan het spel een nieuwe technische ID aanmaken.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Sessiecookies (indien aanwezig)</h2>
            <p>
              Als de applicatie achter een hostingplatform of CDN draait, kunnen er technische cookies of
              headers worden gebruikt voor beveiliging, sessies of prestaties. Die worden door de
              infrastructuur geplaatst, niet om je gedrag op deze site te volgen voor advertenties.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Voorkeuren</h2>
            <p>
              Het wisselen van thema gebeurt lokaal; er is geen aparte cookiemodal nodig voor die ene
              functionele voorkeur, maar we informeren hier transparant over de opslag. Bij uitbreiding met
              analytics of embedded content van derden zou een cookiestatement worden bijgewerkt.
            </p>
          </section>
        </CardContent>
      </Card>
    </PageContainer>
  );
}

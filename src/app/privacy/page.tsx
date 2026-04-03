import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/page-container";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy | Vier-op-een-rij",
  description: "Privacyverklaring voor Vier-op-een-rij.",
};

export default function PrivacyPage() {
  return (
    <PageContainer className="max-w-3xl">
      <h1 className="font-heading text-3xl font-black tracking-tight">Privacy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Laatst bijgewerkt: {new Date().toLocaleDateString("nl-NL", { year: "numeric", month: "long", day: "numeric" })}
      </p>

      <Card className="mt-6 border-0 bg-card/95 shadow-lg">
        <CardContent className="space-y-5 pt-6 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Wat is Vier-op-een-rij?</h2>
            <p>
              Vier-op-een-rij is een woordassociatiespel dat in de browser wordt aangeboden. Deze pagina
              beschrijft hoe we met persoonsgegevens en metagegevens omgaan wanneer je de site gebruikt.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Welke gegevens verwerken we?</h2>
            <ul className="list-inside list-disc space-y-1">
              <li>
                <strong className="text-foreground">Antwoorden op associatietaken.</strong> De woorden die je
                invoert bij cues worden opgeslagen om aggregaties (populaire antwoorden) te kunnen tonen en
                het spel te verbeteren. Dit gebeurt in samenhang met een technische gebruikers-ID (zie
                hieronder).
              </li>
              <li>
                <strong className="text-foreground">Technische gebruikers-ID.</strong> In je browser wordt
                een willekeurige identifier (UUID) in{" "}
                <Link href="/cookies" className="text-primary underline-offset-4 hover:underline">
                  lokale opslag
                </Link>{" "}
                bewaard, zodat antwoorden aan een sessie gekoppeld kunnen worden zonder dat je een account
                hoeft aan te maken.
              </li>
              <li>
                <strong className="text-foreground">Hall of Fame-naam.</strong> Als je een optionele
                gebruikersnaam voor het klassement opslaat, wordt die naam gekoppeld aan je technische ID.
              </li>
              <li>
                <strong className="text-foreground">IP-adres (beperkt).</strong> Voor beveiliging en
                misbruikbeperking kan het IP-adres van verzoeken in gehashte of geaggregeerde vorm worden
                verwerkt, zoals gebruikelijk is bij webapplicaties achter een hostingplatform.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Doelen</h2>
            <p>
              We gebruiken deze gegevens om het spel te laten werken (opslaan van antwoorden, streaks,
              klassement), om statistieken te tonen en om misbruik (bijvoorbeeld spam of rate limits) te
              beperken.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Bewaartermijn</h2>
            <p>
              Gegevens worden bewaard zolang dat nodig is voor het functioneren van het spel en de
              woordassociatie-statistieken, tenzij een kortere termijn technisch of wettelijk vereist is.
              Sessies voor bepaalde spelmodi kunnen na enige tijd automatisch worden opgeruimd.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Je rechten</h2>
            <p>
              Onder de AVG heb je onder meer recht op inzage, correctie en verwijdering van persoonsgegevens
              en het indienen van een klacht bij een toezichthouder. Omdat identificatie via een
              browser-ID gaat, kan het nodig zijn om aanvullende informatie te verifiëren als je een verzoek
              indient.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Contact</h2>
            {process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() ? (
              <p>
                Voor privacyvragen kun je mailen naar{" "}
                <a
                  className="font-medium text-primary underline-offset-4 hover:underline"
                  href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL.trim()}`}
                >
                  {process.env.NEXT_PUBLIC_CONTACT_EMAIL.trim()}
                </a>
                .
              </p>
            ) : (
              <p>
                Voor privacyvragen: neem contact op met de beheerder van deze site via het kanaal dat
                daar wordt gepubliceerd (bijvoorbeeld een e-mailadres op de homepage).
              </p>
            )}
          </section>

          <section className="space-y-2">
            <h2 className="font-heading text-lg font-semibold text-foreground">Wijzigingen</h2>
            <p>
              Deze verklaring kan worden bijgewerkt. Controleer de datum hierboven voor de laatste versie.
            </p>
          </section>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Deze tekst is algemeen bedoeld en vormt geen juridisch advies. Laat een tekst nakijken door een
        specialist als je specifieke eisen hebt (bijv. bedrijfsmatig gebruik of tracking).
      </p>
    </PageContainer>
  );
}

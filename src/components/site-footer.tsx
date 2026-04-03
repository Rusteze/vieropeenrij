"use client";

import Link from "next/link";
import { Bubbles } from "lucide-react";
import { AssociationWordSearch } from "@/components/association-word-search";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-border/60 bg-muted/25">
      <div className="mx-auto max-w-5xl px-3 py-10 pb-28 sm:px-4 md:pb-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2 font-heading text-sm font-semibold">
              <Bubbles className="size-4 text-primary" aria-hidden />
              Associatiewolk
            </div>
            <p className="text-sm text-muted-foreground">
              Bekijk welke woorden het vaakst geassocieerd worden met een gekozen woord — als gekleurde
              ballen.{" "}
              <Link href="/associaties" className="font-medium text-primary underline-offset-4 hover:underline">
                Open de zoekpagina
              </Link>
              .
            </p>
            <AssociationWordSearch compact idPrefix="footer" />
          </div>

          <div className="space-y-3">
            <p className="font-heading text-sm font-semibold">Juridisch</p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/privacy" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/cookies" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                  Cookies &amp; lokale opslag
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2 text-sm text-muted-foreground lg:pt-7">
            <p className="font-heading font-semibold text-foreground">Vier-op-een-rij</p>
            <p>Nederlandse woordassociatiegame.</p>
          </div>
        </div>

        <p className="mt-10 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Vier-op-een-rij
        </p>
      </div>
    </footer>
  );
}

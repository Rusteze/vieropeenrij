"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { fetchAggregate } from "@/lib/api";
import type { AggregateResponse } from "@/lib/types";
import { AssociationBubbles } from "@/components/association-bubbles";
import { AssociationWordSearch } from "@/components/association-word-search";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageContainer } from "@/components/page-container";

const TOP_ASSOCIATIONS = 20;

export function AssociatiesCueContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const includeFromQuery = searchParams.get("include")?.trim() || undefined;
  const raw = typeof params.cue === "string" ? params.cue : "";
  const cue = raw ? decodeURIComponent(raw) : "";
  const cueValid = Boolean(cue);

  const [data, setData] = useState<AggregateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(cueValid);

  useEffect(() => {
    if (!cueValid) {
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setLoading(true);
      setError(null);
      fetchAggregate(cue, {
        limit: TOP_ASSOCIATIONS,
        include: includeFromQuery,
      })
        .then((res) => {
          if (!cancelled) setData(res);
        })
        .catch(() => {
          if (!cancelled) setError("Kon associaties niet laden.");
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    });
    return () => {
      cancelled = true;
    };
  }, [cue, cueValid, includeFromQuery]);

  return (
    <PageContainer className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => router.back()}
          className={buttonVariants({ variant: "ghost", size: "sm", className: "gap-1 -ml-2" })}
        >
          <ArrowLeft size={16} />
          Terug
        </button>
        <Link href="/result" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Naar resultaat
        </Link>
        <Link href="/associaties" className={buttonVariants({ variant: "outline", size: "sm" })}>
          Zoekpagina
        </Link>
      </div>

      <Card className="border-0 bg-card/95 shadow-xl">
        <CardHeader className="space-y-6">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Associaties bij dit woord
            </p>
            <CardTitle className="font-heading text-3xl font-black sm:text-4xl">
              {(data?.cue ?? cue) || "…"}
            </CardTitle>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Ander woord</p>
            <p className="text-xs text-muted-foreground">
              Typ een nieuw woord om direct die associatiewolk te laden (zonder via het menu te gaan).
            </p>
            <AssociationWordSearch
              idPrefix="associaties-cue"
              defaultValue={(data?.cue ?? cue) || ""}
              embedded
            />
          </div>
        </CardHeader>
        <CardContent>
          {!cueValid ? (
            <p className="py-8 text-center text-destructive">Ongeldig woord.</p>
          ) : loading ? (
            <p className="py-12 text-center text-muted-foreground">Laden…</p>
          ) : error ? (
            <p className="py-8 text-center text-destructive">{error}</p>
          ) : !data?.top?.length ? (
            <p className="py-8 text-center text-muted-foreground">
              Geen associatiedata voor dit woord.
            </p>
          ) : (
            <AssociationBubbles rows={data.top} />
          )}
        </CardContent>
      </Card>
    </PageContainer>
  );
}

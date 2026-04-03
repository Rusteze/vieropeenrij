"use client";

import { useEffect } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/page-container";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      console.error(error);
    }
  }, [error]);

  return (
    <PageContainer className="flex flex-col items-center justify-center gap-6 py-16 text-center">
      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-bold">Er ging iets mis</h1>
        <p className="max-w-md text-muted-foreground text-sm">
          Probeer het opnieuw. Blijft het probleem? Controleer je netwerk en of de API bereikbaar is.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => reset()}
          className={buttonVariants({ variant: "default" })}
        >
          Opnieuw proberen
        </button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Naar home
        </Link>
      </div>
    </PageContainer>
  );
}

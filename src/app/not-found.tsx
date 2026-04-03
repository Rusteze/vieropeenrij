"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/components/page-container";

export default function NotFound() {
  return (
    <PageContainer className="flex flex-col items-center justify-center gap-6 py-16 text-center">
      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">404</p>
        <h1 className="font-heading text-2xl font-bold">Pagina niet gevonden</h1>
        <p className="max-w-md text-muted-foreground text-sm">
          Deze URL bestaat niet of is verplaatst.
        </p>
      </div>
      <Link href="/" className={buttonVariants({ variant: "default" })}>
        Naar home
      </Link>
    </PageContainer>
  );
}

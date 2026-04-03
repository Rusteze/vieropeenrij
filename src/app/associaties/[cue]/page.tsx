import { Suspense } from "react";
import { AssociatiesCueContent } from "./associaties-cue-content";

function AssociatiesCueFallback() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-12">
      <p className="text-center text-muted-foreground">Laden…</p>
    </div>
  );
}

export default function AssociatiesCuePage() {
  return (
    <Suspense fallback={<AssociatiesCueFallback />}>
      <AssociatiesCueContent />
    </Suspense>
  );
}

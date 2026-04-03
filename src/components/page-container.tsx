import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  children: ReactNode;
  className?: string;
};

export function PageContainer({ children, className }: Props) {
  return (
    <main
      className={cn(
        "mx-auto min-h-screen w-full max-w-5xl px-3 py-4 sm:px-4",
        className,
      )}
    >
      {children}
    </main>
  );
}

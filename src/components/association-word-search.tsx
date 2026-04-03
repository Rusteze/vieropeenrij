"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  /** Compacte variant voor in de footer. */
  compact?: boolean;
  idPrefix?: string;
  /** Vult het veld en werkt mee bij navigatie (bijv. huidige cue op de ballenpagina). */
  defaultValue?: string;
  /** Extra visuele rand; gebruik op de ballenpagina. */
  embedded?: boolean;
};

export function AssociationWordSearch({
  className,
  compact = false,
  idPrefix = "assoc",
  defaultValue = "",
  embedded = false,
}: Props) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);

  useEffect(() => {
    setValue(defaultValue);
  }, [defaultValue]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const word = value.trim();
    if (!word) return;
    router.push(`/associaties/${encodeURIComponent(word)}`);
  };

  const form = (
    <form
      onSubmit={submit}
      className={cn(
        "flex w-full flex-col gap-2 sm:flex-row sm:items-stretch",
        embedded && "sm:items-center",
        className,
      )}
    >
      <label htmlFor={`${idPrefix}-woord`} className="sr-only">
        Woord voor associatiewolk
      </label>
      <div
        className={cn(
          "relative min-w-0 flex-1",
          embedded && "sm:max-w-xl",
        )}
      >
        {embedded ? (
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
        ) : null}
        <Input
          id={`${idPrefix}-woord`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Typ een woord…"
          maxLength={80}
          autoComplete="off"
          className={cn(
            compact ? "h-9 sm:max-w-xs" : "h-11 sm:max-w-md",
            embedded && "h-11 pl-10 sm:max-w-none",
          )}
        />
      </div>
      <button
        type="submit"
        className={buttonVariants({
          size: compact ? "sm" : "default",
          className: cn("shrink-0", embedded && "h-11 sm:px-6"),
        })}
      >
        {embedded ? "Zoeken" : "Bekijk associaties"}
      </button>
    </form>
  );

  if (embedded) {
    return (
      <div
        className={cn(
          "rounded-2xl border border-border/80 bg-gradient-to-br from-muted/60 to-muted/30 p-4 shadow-inner",
        )}
      >
        {form}
      </div>
    );
  }

  return form;
}

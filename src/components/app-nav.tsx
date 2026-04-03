"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Gamepad2, FlaskConical, Trophy } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/game", label: "Spel", icon: Gamepad2 },
  { href: "/study", label: "Oefenen", icon: FlaskConical },
  { href: "/hall-of-fame", label: "Klassement", icon: Trophy },
];

export function AppNav() {
  const pathname = usePathname();
  const [isTyping, setIsTyping] = useState(false);
  const shouldAutoHide =
    pathname === "/game" || pathname === "/study" || pathname === "/hall-of-fame/play";

  useEffect(() => {
    if (!shouldAutoHide) return;

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") {
        setIsTyping(true);
      }
    };

    const onFocusOut = () => {
      setIsTyping(false);
    };

    window.addEventListener("focusin", onFocusIn);
    window.addEventListener("focusout", onFocusOut);
    return () => {
      window.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("focusout", onFocusOut);
    };
  }, [shouldAutoHide]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-3 sm:px-4">
          <Link href="/" className="font-heading text-base font-bold tracking-tight">
            Vier-op-een-rij
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm transition-colors",
                    active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <ThemeToggle className="h-9 px-2.5 text-[11px]" />
        </div>
      </header>

      <nav
        className={cn(
          "fixed right-2 bottom-2 left-2 z-40 rounded-2xl border border-border/70 bg-card/95 p-1 shadow-xl backdrop-blur transition-transform duration-200 md:hidden",
          shouldAutoHide && isTyping ? "translate-y-24" : "translate-y-0",
        )}
      >
        <div className="grid grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl px-2 py-2 text-[11px]",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <div className="h-20 md:hidden" />
    </>
  );
}

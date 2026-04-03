"use client";

import { motion } from "framer-motion";
import type { AggregateRow } from "@/lib/types";

function bubbleDiameterPx(count: number, counts: number[]): number {
  const minPx = 72;
  const maxPx = 176;
  const nums = counts.filter((n) => n > 0);
  if (nums.length === 0) return minPx;
  const minC = Math.min(...nums);
  const maxC = Math.max(...nums);
  if (maxC <= minC) return (minPx + maxPx) / 2;
  const sn = Math.sqrt(count);
  const sMin = Math.sqrt(minC);
  const sMax = Math.sqrt(maxC);
  const t = (sn - sMin) / (sMax - sMin);
  return minPx + Math.min(1, Math.max(0, t)) * (maxPx - minPx);
}

function pastelHue(i: number): number {
  return (i * 137.508) % 360;
}

function pastelGradient(h: number): string {
  return `linear-gradient(158deg, hsl(${h} 36% 93%), hsl(${h} 40% 84%))`;
}

function textSizeClass(d: number): string {
  if (d >= 130) return "text-[15px] leading-snug";
  if (d >= 100) return "text-sm leading-snug";
  return "text-xs leading-snug";
}

type Props = {
  rows: AggregateRow[];
};

export function AssociationBubbles({ rows }: Props) {
  const counts = rows.map((r) => r.count);

  return (
    <div
      className="flex flex-wrap content-start justify-center gap-5 p-4 sm:gap-6 sm:p-6"
      lang="nl"
    >
      {rows.map((row, i) => {
        const d = bubbleDiameterPx(row.count, counts);
        const h = pastelHue(i);
        return (
          <motion.div
            key={`${row.word}-${i}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: Math.min(i * 0.008, 0.7) }}
            className="flex shrink-0 select-none items-center justify-center rounded-full px-3 text-center shadow-sm ring-1 ring-black/[0.06] dark:ring-black/20"
            style={{
              width: d,
              height: d,
              background: pastelGradient(h),
            }}
            title={`${row.word}: ${row.count}×`}
          >
            <span
              className={`line-clamp-4 max-h-full max-w-[calc(100%-8px)] hyphens-auto break-words font-semibold tracking-tight text-slate-900 ${textSizeClass(d)}`}
            >
              {row.word}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}

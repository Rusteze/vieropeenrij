"use client";

import { motion } from "framer-motion";

export function ConfettiBurst() {
  const pieces = Array.from({ length: 18 }, (_, index) => ({
    id: index,
    x: (index % 6) * 16 - 40,
    y: Math.floor(index / 6) * -18 - 10,
    rotate: (index * 37) % 180,
  }));

  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 flex justify-center">
      {pieces.map((piece) => (
        <motion.span
          key={piece.id}
          initial={{ opacity: 0, y: 0, x: 0, rotate: 0, scale: 0.8 }}
          animate={{
            opacity: [0, 1, 1, 0],
            y: [0, piece.y, piece.y - 8],
            x: [0, piece.x, piece.x * 1.15],
            rotate: [0, piece.rotate, piece.rotate + 40],
            scale: [0.7, 1, 0.9],
          }}
          transition={{ duration: 1.1, delay: piece.id * 0.015, ease: "easeOut" }}
          className="absolute h-2 w-2 rounded-sm bg-accent"
        />
      ))}
    </div>
  );
}

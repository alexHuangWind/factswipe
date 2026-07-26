"use client";

import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { placeholderFor } from "@/lib/placeholders";
import type { Category, Guess, PublicCard } from "@/lib/types";

const categoryLabels: Record<Category, string> = {
  politics: "Politics",
  tech: "Tech",
  entertainment: "Entertainment",
  finance: "Finance",
  health: "Health",
  history: "History",
  ai_image: "AI Image",
  society: "Society",
  science: "Science",
};

const categoryGradients: Record<Category, string> = {
  politics: "linear-gradient(135deg, #3b2f63 0%, #b2455d 100%)",
  tech: "linear-gradient(135deg, #0f766e 0%, #2563eb 100%)",
  entertainment: "linear-gradient(135deg, #be185d 0%, #f97316 100%)",
  finance: "linear-gradient(135deg, #14532d 0%, #ca8a04 100%)",
  health: "linear-gradient(135deg, #15803d 0%, #06b6d4 100%)",
  history: "linear-gradient(135deg, #713f12 0%, #7c2d12 100%)",
  ai_image: "linear-gradient(135deg, #6d28d9 0%, #0891b2 100%)",
  society: "linear-gradient(135deg, #334155 0%, #dc2626 100%)",
  science: "linear-gradient(135deg, #1d4ed8 0%, #7c3aed 100%)",
};

type SwipeCommand = {
  id: number;
  guess: Guess;
};

type CardStackProps = {
  cards: PublicCard[];
  activeIndex: number;
  disabled: boolean;
  command: SwipeCommand | null;
  onDecision: (guess: Guess, decidedAt: number) => void;
};

export function CardStack({
  cards,
  activeIndex,
  disabled,
  command,
  onDecision,
}: CardStackProps) {
  const visibleCards = useMemo(
    () => cards.slice(activeIndex, activeIndex + 3),
    [cards, activeIndex],
  );

  return (
    <div className="relative mx-auto h-[590px] w-full max-w-[390px]">
      {visibleCards
        .map((card, offset) => (
          <SwipeCard
            key={card.id}
            card={card}
            command={offset === 0 ? command : null}
            disabled={disabled || offset !== 0}
            isTop={offset === 0}
            stackOffset={offset}
            onDecision={onDecision}
          />
        ))
        .reverse()}
    </div>
  );
}

function SwipeCard({
  card,
  command,
  disabled,
  isTop,
  stackOffset,
  onDecision,
}: {
  card: PublicCard;
  command: SwipeCommand | null;
  disabled: boolean;
  isTop: boolean;
  stackOffset: number;
  onDecision: (guess: Guess, decidedAt: number) => void;
}) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-16, 0, 16]);
  const fakeOpacity = useTransform(x, [-150, -50], [1, 0]);
  const realOpacity = useTransform(x, [50, 150], [0, 1]);
  const [imageFailed, setImageFailed] = useState(false);
  const isAnimating = useRef(false);
  const lastCommandId = useRef<number | null>(null);
  const isWebp = card.imageUrl?.endsWith(".webp") ?? false;
  const imgSrc = isWebp ? card.imageUrl : placeholderFor(card.id);

  useEffect(() => {
    x.set(0);
    y.set(0);
    setImageFailed(false);
    isAnimating.current = false;
  }, [card.id, x, y]);

  useEffect(() => {
    if (!command || command.id === lastCommandId.current || disabled) {
      return;
    }

    lastCommandId.current = command.id;
    void flyOut(command.guess);
  }, [command, disabled]);

  async function flyOut(guess: "real" | "fake") {
    if (isAnimating.current) {
      return;
    }

    isAnimating.current = true;
    const decidedAt = Date.now();
    const target = guess === "real" ? { x: 520, y: 24 } : { x: -520, y: 24 };

    await Promise.all([
      animate(x, target.x, { duration: 0.28, ease: "easeIn" }).finished,
      animate(y, target.y, { duration: 0.28, ease: "easeIn" }).finished,
    ]);

    onDecision(guess, decidedAt);
  }

  async function snapBack() {
    await Promise.all([
      animate(x, 0, { type: "spring", stiffness: 460, damping: 34 }).finished,
      animate(y, 0, { type: "spring", stiffness: 460, damping: 34 }).finished,
    ]);
  }

  function handleDragEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (disabled || isAnimating.current) {
      return;
    }

    const { x: offsetX } = info.offset;

    if (offsetX > 110) {
      void flyOut("real");
      return;
    }

    if (offsetX < -110) {
      void flyOut("fake");
      return;
    }

    void snapBack();
  }

  return (
    <motion.article
      className={`absolute inset-0 overflow-hidden rounded-[28px] border border-white/10 bg-zinc-900 text-white shadow-2xl shadow-black/40 ${
        isTop ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"
      }`}
      drag={isTop && !disabled ? "x" : false}
      dragElastic={0.18}
      style={{
        x: isTop ? x : 0,
        y: isTop ? y : stackOffset * 18,
        rotate: isTop ? rotate : 0,
        scale: 1 - stackOffset * 0.055,
        zIndex: 10 - stackOffset,
      }}
      onDragEnd={handleDragEnd}
    >
      <div className="relative h-full">
        <div className="relative h-[42%] overflow-hidden bg-zinc-800">
          {imgSrc && !imageFailed ? (
            <img
              alt=""
              className="h-full w-full object-cover"
              draggable={false}
              src={imgSrc}
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center px-8 text-center text-sm font-bold uppercase tracking-[0.22em] text-white/70"
              style={{ background: categoryGradients[card.category] }}
            >
              {categoryLabels[card.category]}
            </div>
          )}
          {isTop ? (
            <>
              <motion.div
                className="absolute right-5 top-5 rotate-12 rounded-2xl border-2 border-rose-300 bg-rose-500/90 px-4 py-2 text-2xl font-black text-white shadow-lg"
                style={{ opacity: fakeOpacity }}
              >
                FAKE
              </motion.div>
              <motion.div
                className="absolute left-5 top-5 -rotate-12 rounded-2xl border-2 border-emerald-200 bg-emerald-500/90 px-4 py-2 text-2xl font-black text-white shadow-lg"
                style={{ opacity: realOpacity }}
              >
                REAL
              </motion.div>
            </>
          ) : null}
        </div>

        <div className="flex h-[58%] min-h-0 flex-col p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold text-cyan-100">
              {categoryLabels[card.category]}
            </span>
            <span className="text-sm font-bold tracking-[0.18em] text-amber-300">
              {"★".repeat(card.difficulty)}
              <span className="text-zinc-600">
                {"★".repeat(5 - card.difficulty)}
              </span>
            </span>
          </div>

          <h2 className="text-balance text-2xl font-black leading-tight tracking-tight text-white">
            {card.title}
          </h2>
          <p className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain text-[15px] leading-6 text-zinc-300">
            {card.summary}
          </p>
          {card.imageCredit ? (
            <p className="pt-3 text-xs leading-5 text-zinc-500">
              {card.imageCredit}
            </p>
          ) : null}
        </div>
      </div>
    </motion.article>
  );
}

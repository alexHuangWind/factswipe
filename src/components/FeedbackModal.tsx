"use client";

import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { useEffect, useState } from "react";
import type { JudgmentResult, PublicCard } from "@/lib/types";

const verdictLabels: Record<JudgmentResult["verdict"], string> = {
  real: "True",
  fake: "False",
  satire: "Satire",
  misleading: "Misleading",
};

type FeedbackModalProps = {
  card: PublicCard;
  result: JudgmentResult;
  userId: string;
  onNext: () => void;
};

export function FeedbackModal({
  card,
  result,
  userId,
  onNext,
}: FeedbackModalProps) {
  const [selectedValue, setSelectedValue] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const x = useMotionValue(0);
  const dragOpacity = useTransform(x, [-240, 0, 240], [0.35, 1, 0.35]);

  async function handleDragEnd(
    _: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) {
    // Either direction dismisses to the next card — the judgment is already in.
    if (Math.abs(info.offset.x) > 110) {
      const direction = info.offset.x > 0 ? 1 : -1;
      await animate(x, direction * 640, { duration: 0.2, ease: "easeIn" }).finished;
      onNext();
      return;
    }
    void animate(x, 0, { type: "spring", stiffness: 420, damping: 34 });
  }

  useEffect(() => {
    const storedValue = window.sessionStorage.getItem(`fs_feedback_${card.id}`);
    setSelectedValue(storedValue === null ? null : storedValue === "true");
  }, [card.id]);

  async function sendFeedback(valuable: boolean) {
    setSelectedValue(valuable);
    setSubmitting(true);
    window.sessionStorage.setItem(`fs_feedback_${card.id}`, String(valuable));

    try {
      await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, cardId: card.id, valuable }),
      });
    } catch {
      window.sessionStorage.removeItem(`fs_feedback_${card.id}`);
      setSelectedValue(null);
    } finally {
      setSubmitting(false);
    }
  }

  const title =
    result.correct && result.verdict === "real"
      ? "Correct. This one is true."
      : result.correct
        ? "You spotted it."
        : "This one fooled you.";

  const titleClass = result.correct ? "text-emerald-300" : "text-rose-300";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 px-4 pb-4 pt-10 backdrop-blur-sm sm:items-center">
      <motion.section
        className="max-h-[96vh] w-full max-w-[430px] cursor-grab overflow-y-auto rounded-[24px] border border-white/10 bg-zinc-950 p-4 text-white shadow-2xl shadow-black/50 active:cursor-grabbing"
        drag="x"
        dragElastic={0.2}
        style={{ x, opacity: dragOpacity }}
        onDragEnd={handleDragEnd}
      >
        <div className="mb-4">
          <p className={`text-2xl font-black tracking-tight ${titleClass}`}>
            {title}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className="rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm font-semibold text-white">
              Correct answer: {verdictLabels[result.verdict]}
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          <InfoBlock title="Why it fools people" content={result.misleadingPoints} />
          <InfoBlock title="How to spot it" content={result.tip} />
          <InfoBlock title="Evidence" content={result.evidence} />

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
            <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.16em] text-zinc-400">
              Source
            </p>
            <a
              className="text-sm font-semibold text-cyan-200 underline decoration-cyan-200/40 underline-offset-4"
              href={result.sourceUrl}
              rel="noreferrer"
              target="_blank"
            >
              {result.sourceName}
            </a>
          </div>
        </div>

        <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3">
          <p className="mb-2 text-sm font-semibold text-zinc-200">
            Was this worth practicing?
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <FeedbackButton
              active={selectedValue === true}
              disabled={submitting}
              label="👍"
              onClick={() => sendFeedback(true)}
            />
            <FeedbackButton
              active={selectedValue === false}
              disabled={submitting}
              label="👎"
              onClick={() => sendFeedback(false)}
            />
          </div>
        </div>

        <button
          className="mt-3 w-full rounded-2xl bg-white px-5 py-3.5 text-base font-black text-zinc-950 transition hover:bg-zinc-200 active:scale-[0.98]"
          type="button"
          onClick={onNext}
        >
          Next
        </button>
        <p className="mt-2 text-center text-xs font-semibold text-zinc-500">
          Swipe left or right to continue
        </p>
      </motion.section>
    </div>
  );
}

function InfoBlock({ title, content }: { title: string; content: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
      <p className="mb-1.5 text-xs font-bold uppercase tracking-[0.16em] text-zinc-400">
        {title}
      </p>
      <p className="whitespace-pre-line text-sm leading-5 text-zinc-100">
        {content}
      </p>
    </div>
  );
}

function FeedbackButton({
  active,
  disabled,
  label,
  onClick,
}: {
  active: boolean;
  disabled: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`rounded-2xl border px-4 py-2.5 text-2xl transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-60 ${
        active
          ? "border-cyan-300 bg-cyan-300/20"
          : "border-white/10 bg-white/5 hover:bg-white/10"
      }`}
      disabled={disabled}
      type="button"
      onClick={onClick}
    >
      {label}
    </button>
  );
}

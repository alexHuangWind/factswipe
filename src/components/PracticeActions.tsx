"use client";

import type { Guess } from "@/lib/types";

export function ActionButton({
  disabled,
  label,
  tone,
  onClick,
}: {
  disabled: boolean;
  label: string;
  tone: Guess;
  onClick: () => void;
}) {
  const tones = {
    fake: "border-rose-300/30 bg-rose-500/15 text-rose-100 hover:bg-rose-500/25",
    real: "border-emerald-300/30 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25",
  };

  return (
    <button
      className={`h-14 rounded-2xl border text-base font-black transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 ${tones[tone]}`}
      disabled={disabled}
      type="button"
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export function CenteredState({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <section className="flex flex-1 flex-col items-center justify-center text-center">
      <p className="text-2xl font-black">{title}</p>
      <p className="mt-2 text-sm text-zinc-400">{detail}</p>
    </section>
  );
}

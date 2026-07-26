"use client";

import { useEffect, useState } from "react";
import { CardStack } from "@/components/CardStack";
import { FeedbackModal } from "@/components/FeedbackModal";
import { ActionButton, CenteredState } from "@/components/PracticeActions";
import { getAnonymousUserId } from "@/lib/user";
import type { Guess, JudgmentResult, PublicCard } from "@/lib/types";

type Phase = "loading" | "error" | "intro" | "play" | "done";

type ChallengeData = {
  cards: PublicCard[];
  creatorScore: number;
  n: number;
};

type ModalState = { card: PublicCard; result: JudgmentResult };

export function ChallengeClient({ token }: { token: string }) {
  const [phase, setPhase] = useState<Phase>("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [data, setData] = useState<ChallengeData | null>(null);
  const [userId, setUserId] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [myScore, setMyScore] = useState(0);
  const [modalState, setModalState] = useState<ModalState | null>(null);
  const [command, setCommand] = useState<{ id: number; guess: Guess } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setUserId(getAnonymousUserId());
    let active = true;
    (async () => {
      try {
        const response = await fetch(`/api/challenges/${token}`, { cache: "no-store" });
        const body = (await response.json()) as ChallengeData & { error?: string };
        if (!response.ok) throw new Error(body.error ?? "Challenge not found");
        if (!active) return;
        setData(body);
        setPhase("intro");
      } catch (err) {
        if (!active) return;
        setErrorMsg(err instanceof Error ? err.message : "Challenge not found");
        setPhase("error");
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  const cards = data?.cards ?? [];
  const total = data?.n ?? cards.length;
  const activeCard = cards[activeIndex] ?? null;

  function requestDecision(guess: Guess) {
    if (!activeCard || submitting || modalState) return;
    setCommand({ id: Date.now(), guess });
  }

  async function submitAnswer(guess: Guess) {
    if (!activeCard) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/challenges/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, cardId: activeCard.id, guess }),
      });
      const result = (await response.json()) as JudgmentResult & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not score that card");
      if (result.correct) setMyScore((value) => value + 1);
      setModalState({ card: activeCard, result });
    } catch {
      advance();
    } finally {
      setSubmitting(false);
    }
  }

  function advance() {
    setModalState(null);
    setActiveIndex((value) => {
      const next = value + 1;
      if (next >= cards.length) setPhase("done");
      return next;
    });
  }

  async function shareChallenge() {
    const url = window.location.href;
    const text = `I scored ${myScore}/${total} on this FactSwipe challenge. Your turn — can you beat it?`;
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: "FactSwipe", text, url });
      } else if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      // dismissed — no-op
    }
  }

  return (
    <main className="min-h-screen bg-[#07080d] px-4 pb-6 pt-5 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-44px)] w-full max-w-[430px] flex-col">
        <header className="mb-5">
          <p className="text-2xl font-black tracking-tight">FactSwipe</p>
          <p className="mt-1 text-xs font-semibold text-zinc-500">Challenge mode</p>
        </header>

        {phase === "loading" ? (
          <CenteredState title="Loading challenge" detail="Fetching the cards" />
        ) : phase === "error" ? (
          <CenteredState title="Challenge unavailable" detail={errorMsg} />
        ) : phase === "intro" ? (
          <Intro
            creatorScore={data?.creatorScore ?? 0}
            total={total}
            onStart={() => setPhase("play")}
          />
        ) : phase === "done" ? (
          <Result
            myScore={myScore}
            creatorScore={data?.creatorScore ?? 0}
            total={total}
            onShare={shareChallenge}
          />
        ) : (
          <>
            <p className="mb-3 text-center text-sm font-bold text-zinc-400">
              Card {Math.min(activeIndex + 1, total)} of {total}
            </p>
            <CardStack
              activeIndex={activeIndex}
              cards={cards}
              command={command}
              disabled={submitting || Boolean(modalState)}
              onDecision={submitAnswer}
            />
            <div className="mt-auto grid grid-cols-2 items-center gap-3 pb-3 pt-5">
              <ActionButton
                disabled={submitting || Boolean(modalState)}
                label="Fake"
                tone="fake"
                onClick={() => requestDecision("fake")}
              />
              <ActionButton
                disabled={submitting || Boolean(modalState)}
                label="Real"
                tone="real"
                onClick={() => requestDecision("real")}
              />
            </div>
          </>
        )}
      </div>

      {modalState ? (
        <FeedbackModal
          card={modalState.card}
          result={modalState.result}
          userId={userId}
          onNext={advance}
        />
      ) : null}
    </main>
  );
}

function Intro({
  creatorScore,
  total,
  onStart,
}: {
  creatorScore: number;
  total: number;
  onStart: () => void;
}) {
  return (
    <section className="flex flex-1 flex-col justify-center text-center">
      <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/30">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-200">
          You&apos;ve been challenged
        </p>
        <h1 className="mt-3 text-3xl font-black tracking-tight">
          Someone scored {creatorScore}/{total}
        </h1>
        <p className="mt-4 text-base font-semibold leading-7 text-zinc-400">
          Same {total} stories. Swipe Fake or Real. Can you beat their score?
        </p>
        <button
          className="mt-7 inline-flex h-12 items-center justify-center rounded-2xl bg-white px-8 text-base font-black text-zinc-950 transition hover:bg-zinc-200 active:scale-95"
          type="button"
          onClick={onStart}
        >
          Start the challenge
        </button>
      </div>
    </section>
  );
}

function Result({
  myScore,
  creatorScore,
  total,
  onShare,
}: {
  myScore: number;
  creatorScore: number;
  total: number;
  onShare: () => void;
}) {
  const headline =
    myScore > creatorScore
      ? "You win 🏆"
      : myScore === creatorScore
        ? "Dead tie 🤝"
        : "So close — rematch?";

  return (
    <section className="flex flex-1 flex-col justify-center text-center">
      <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/30">
        <h1 className="text-3xl font-black tracking-tight">{headline}</h1>
        <div className="mt-6 flex items-center justify-center gap-6">
          <Score label="You" value={myScore} total={total} highlight />
          <span className="text-2xl font-black text-zinc-600">vs</span>
          <Score label="Them" value={creatorScore} total={total} />
        </div>
        <div className="mt-8 flex flex-col gap-3">
          <a
            className="inline-flex h-12 items-center justify-center rounded-2xl bg-white px-6 text-base font-black text-zinc-950 transition hover:bg-zinc-200 active:scale-95"
            href="/"
          >
            Train on FactSwipe
          </a>
          <button
            className="inline-flex h-12 items-center justify-center rounded-2xl border border-cyan-300/35 bg-cyan-300/15 px-6 text-sm font-black text-cyan-50 transition active:scale-95"
            type="button"
            onClick={onShare}
          >
            Share this challenge
          </button>
        </div>
      </div>
    </section>
  );
}

function Score({
  label,
  value,
  total,
  highlight,
}: {
  label: string;
  value: number;
  total: number;
  highlight?: boolean;
}) {
  return (
    <div>
      <p
        className={`text-4xl font-black ${highlight ? "text-cyan-200" : "text-zinc-300"}`}
      >
        {value}
        <span className="text-xl text-zinc-500">/{total}</span>
      </p>
      <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">
        {label}
      </p>
    </div>
  );
}

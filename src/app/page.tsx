"use client";

import { useEffect, useRef, useState } from "react";
import { CardStack } from "@/components/CardStack";
import { CompletionView } from "@/components/CompletionView";
import { FeedbackModal } from "@/components/FeedbackModal";
import { ActionButton, CenteredState } from "@/components/PracticeActions";
import { ShareGate } from "@/components/ShareGate";
import { TopMenu } from "@/components/TopMenu";
import { getAnonymousUserId } from "@/lib/user";
import type { Guess, JudgmentResult, PublicCard } from "@/lib/types";

const FEED_LIMIT = 30;
// After this many judgments in a day, the user must share to unlock the next batch.
const SHARE_GATE = 100;

type CardsResponse = {
  cards: PublicCard[];
  remaining: number;
  dailyLimitReached: boolean;
  judgedToday?: number;
  today?: string;
};

type ModalState = {
  card: PublicCard;
  result: JudgmentResult;
};

export default function Home() {
  const [userId, setUserId] = useState("");
  const [cards, setCards] = useState<PublicCard[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [modalState, setModalState] = useState<ModalState | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchingMore, setFetchingMore] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [command, setCommand] = useState<{ id: number; guess: Guess } | null>(
    null,
  );
  const [remaining, setRemaining] = useState<number | null>(null);
  const [dailyLimitReached, setDailyLimitReached] = useState(false);
  const [judgedToday, setJudgedToday] = useState(0);
  const [today, setToday] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [shareError, setShareError] = useState("");
  const cardStartedAt = useRef(Date.now());
  const activeCard = cards[activeIndex] ?? null;
  const completed =
    !loading && !fetchingMore && remaining === 0 && activeIndex >= cards.length;
  // Daily share gate: hit SHARE_GATE judgments, not yet unlocked, still cards left today.
  const gateActive =
    !loading &&
    !fetchingMore &&
    judgedToday >= SHARE_GATE &&
    !unlocked &&
    (remaining ?? 0) > 0;
  const loadingNextBatch =
    !loading &&
    !activeCard &&
    !completed &&
    !gateActive &&
    (fetchingMore || (remaining ?? 0) > 0);

  useEffect(() => {
    const anonymousUserId = getAnonymousUserId();
    setUserId(anonymousUserId);
    void loadFeed(anonymousUserId, "initial");
  }, []);

  useEffect(() => {
    if (
      !userId ||
      loading ||
      fetchingMore ||
      modalState ||
      activeIndex < cards.length ||
      (remaining ?? 0) <= 0 ||
      (judgedToday >= SHARE_GATE && !unlocked)
    ) {
      return;
    }

    void loadFeed(userId, "more");
  }, [
    activeIndex,
    cards.length,
    fetchingMore,
    judgedToday,
    loading,
    modalState,
    remaining,
    unlocked,
    userId,
  ]);

  async function loadFeed(nextUserId: string, mode: "initial" | "more" | "refresh") {
    const isInitial = mode === "initial";
    const isMore = mode === "more";

    if (isInitial || mode === "refresh") {
      setLoading(true);
    } else if (isMore) {
      setFetchingMore(true);
    }

    setError("");

    try {
      const params = new URLSearchParams({
        userId: nextUserId,
        limit: String(FEED_LIMIT),
      });
      const response = await fetch(`/api/cards/feed?${params.toString()}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as CardsResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "Could not load cards");
      }

      if (isMore) {
        setCards((currentCards) => {
          const currentIds = new Set(currentCards.map((card) => card.id));
          const nextCards = data.cards.filter((card) => !currentIds.has(card.id));
          return [...currentCards, ...nextCards];
        });
      } else {
        setCards(data.cards);
        setActiveIndex(0);
      }

      setRemaining(data.remaining);
      setDailyLimitReached(Boolean(data.dailyLimitReached));
      setJudgedToday(data.judgedToday ?? 0);
      const dayKey = data.today ?? "";
      setToday(dayKey);
      setUnlocked(
        dayKey
          ? window.localStorage.getItem(`fs_unlock_${dayKey}`) === "1"
          : false,
      );
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load cards");
    } finally {
      if (isInitial || mode === "refresh") {
        setLoading(false);
      } else if (isMore) {
        setFetchingMore(false);
      }
    }
  }

  useEffect(() => {
    cardStartedAt.current = Date.now();
  }, [activeIndex]);

  function requestDecision(guess: Guess) {
    if (!activeCard || submitting || modalState) {
      return;
    }

    setCommand({ id: Date.now(), guess });
  }

  async function submitDecision(guess: Guess, decidedAt = Date.now()) {
    if (!activeCard || !userId) {
      return;
    }

    setSubmitting(true);
    setError("");

    const elapsedMs = Math.max(0, decidedAt - cardStartedAt.current);

    try {
      const response = await fetch("/api/judgments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          cardId: activeCard.id,
          guess,
          timeSpentMs: elapsedMs,
        }),
      });

      const data = (await response.json()) as JudgmentResult & { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Could not submit your answer");
      }

      const nextRemaining = remaining === null ? null : Math.max(0, remaining - 1);
      const nextJudgedToday = judgedToday + 1;
      const willGate = nextJudgedToday >= SHARE_GATE && !unlocked;
      const shouldLoadNextBatch =
        activeIndex >= cards.length - 1 && (nextRemaining ?? 0) > 0 && !willGate;

      setRemaining(nextRemaining);
      setJudgedToday(nextJudgedToday);

      if (shouldLoadNextBatch) {
        void loadFeed(userId, "more");
      }

      setModalState({ card: activeCard, result: data });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit your answer",
      );
      advanceCard();
    } finally {
      setSubmitting(false);
    }
  }

  function advanceCard() {
    setModalState(null);
    setCommand(null); // clear consumed swipe command so the next card doesn't auto-fly
    setActiveIndex((value) => value + 1);
  }

  async function handleShareUnlock() {
    if (!userId) {
      return;
    }

    setShareError("");

    try {
      const response = await fetch("/api/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = (await response.json()) as {
        token?: string;
        score?: number;
        n?: number;
        error?: string;
      };

      if (!response.ok || !data.token) {
        throw new Error(data.error ?? "Could not create a challenge");
      }

      const url = `${window.location.origin}/c/${data.token}`;
      const shareData = {
        title: "FactSwipe",
        text: `I scored ${data.score}/${data.n} spotting fake news on FactSwipe. Can you beat me?`,
        url,
      };

      try {
        if (typeof navigator !== "undefined" && navigator.share) {
          await navigator.share(shareData);
        } else if (typeof navigator !== "undefined" && navigator.clipboard) {
          await navigator.clipboard.writeText(url);
        }
      } catch {
        // User dismissed the share sheet — still unlock (can't verify a real send).
      }

      if (today) {
        window.localStorage.setItem(`fs_unlock_${today}`, "1");
      }
      setUnlocked(true);
    } catch (unlockError) {
      setShareError(
        unlockError instanceof Error
          ? unlockError.message
          : "Could not create a challenge",
      );
    }
  }

  return (
    <main className="min-h-screen bg-[#07080d] px-4 pb-6 pt-5 text-white">
      <div className="mx-auto flex min-h-[calc(100vh-44px)] w-full max-w-[430px] flex-col">
        <header className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-2xl font-black tracking-tight">FactSwipe</p>
            <p className="mt-1 text-xs font-semibold text-zinc-500">
              3 minutes a day. Learn to spot fake news.
            </p>
          </div>
          <TopMenu />
        </header>

        {loading ? (
          <CenteredState title="Shuffling cards" detail="Loading your feed" />
        ) : error && cards.length === 0 ? (
          <CenteredState title="Could not load" detail={error} />
        ) : completed ? (
          <CompletionView
            dailyLimitReached={dailyLimitReached}
            loading={loading}
            onRefresh={() => {
              if (userId) {
                void loadFeed(userId, "refresh");
              }
            }}
          />
        ) : gateActive ? (
          <ShareGate error={shareError} onShare={handleShareUnlock} />
        ) : loadingNextBatch ? (
          <CenteredState title="Loading more cards" detail="Finding unanswered cards" />
        ) : (
          <>
            <CardStack
              activeIndex={activeIndex}
              cards={cards}
              command={command}
              disabled={submitting || Boolean(modalState)}
              onDecision={submitDecision}
            />

            {error ? (
              <p className="mt-2 text-center text-sm font-semibold text-rose-300">
                {error}
              </p>
            ) : null}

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
          onNext={advanceCard}
        />
      ) : null}
    </main>
  );
}

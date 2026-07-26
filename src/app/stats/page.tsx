"use client";

import { useEffect, useMemo, useState } from "react";
import { TopMenu } from "@/components/TopMenu";
import { CATEGORY_LABELS, CATEGORY_TIPS } from "@/lib/category";
import type { Category } from "@/lib/types";
import { getAnonymousUserId } from "@/lib/user";

type StatsResponse = {
  todayAccuracy: number | null;
  streak: number;
  totalJudged: number;
  weakestCategory: Category | null;
};

function formatAccuracy(value: number | null) {
  return value === null ? "--" : `${Math.round(value * 100)}%`;
}

export default function StatsPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const userId = getAnonymousUserId();

    async function loadStats() {
      try {
        const response = await fetch(
          `/api/stats?userId=${encodeURIComponent(userId)}`,
          { cache: "no-store" },
        );
        const data = (await response.json()) as StatsResponse & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(data.error ?? "Could not load your stats");
        }

        setStats(data);
      } catch (loadError) {
        setError(
          loadError instanceof Error ? loadError.message : "Could not load your stats",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadStats();
  }, []);

  const shareText = useMemo(() => {
    if (!stats) {
      return "";
    }

    return `My FactSwipe accuracy today is ${formatAccuracy(
      stats.todayAccuracy,
    )}. Current streak: ${stats.streak} days. Total judged: ${stats.totalJudged}.`;
  }, [stats]);

  async function copyShareText() {
    if (!shareText) {
      return;
    }

    await navigator.clipboard.writeText(shareText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="min-h-screen bg-[#07080d] px-4 pb-6 pt-5 text-white">
      <div className="mx-auto w-full max-w-[430px]">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-2xl font-black tracking-tight">
              My Training Stats
            </p>
            <p className="mt-1 text-xs font-semibold text-zinc-500">
              Anonymous records are stored in this browser
            </p>
          </div>
          <TopMenu />
        </header>

        {loading ? (
          <CenteredState title="Loading stats" detail="Syncing your practice history" />
        ) : error ? (
          <CenteredState title="Could not load" detail={error} />
        ) : stats ? (
          <>
            <section className="rounded-[28px] border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/25">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-cyan-200">
                Today's accuracy
              </p>
              <p className="mt-5 text-6xl font-black tracking-tight">
                {formatAccuracy(stats.todayAccuracy)}
              </p>
              <p className="mt-3 text-sm font-semibold text-zinc-400">
                {stats.todayAccuracy === null
                  ? "No valid answers yet today"
                  : "Keep checking both the headline and the source"}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <StatTile label="Streak" value={`${stats.streak} days`} />
                <StatTile label="Total judged" value={`${stats.totalJudged}`} />
              </div>
            </section>

            <section className="mt-4 rounded-[24px] border border-white/10 bg-white/[0.045] p-5">
              <p className="text-xs font-black uppercase tracking-[0.18em] text-zinc-500">
                Weakest category
              </p>
              <p className="mt-3 text-2xl font-black">
                {stats.weakestCategory
                  ? CATEGORY_LABELS[stats.weakestCategory]
                  : "No weak category yet"}
              </p>
              <p className="mt-2 text-sm font-semibold leading-6 text-zinc-400">
                {stats.weakestCategory
                  ? CATEGORY_TIPS[stats.weakestCategory]
                  : "After a few valid answers, you'll see a more tailored practice suggestion here."}
              </p>
            </section>

            <button
              className="mt-5 h-14 w-full rounded-2xl border border-cyan-300/35 bg-cyan-300/15 text-base font-black text-cyan-50 transition active:scale-[0.98]"
              type="button"
              onClick={copyShareText}
            >
              {copied ? "Copied" : "Share scorecard"}
            </button>
          </>
        ) : null}
      </div>
    </main>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
      <p className="text-xs font-bold text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-black text-zinc-100">{value}</p>
    </div>
  );
}

function CenteredState({ title, detail }: { title: string; detail: string }) {
  return (
    <section className="flex min-h-[62vh] flex-col items-center justify-center text-center">
      <p className="text-2xl font-black">{title}</p>
      <p className="mt-2 text-sm text-zinc-400">{detail}</p>
    </section>
  );
}

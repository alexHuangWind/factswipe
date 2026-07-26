"use client";

import { useEffect, useState } from "react";
import { TopMenu } from "@/components/TopMenu";
import { CATEGORY_LABELS } from "@/lib/category";
import type { PublicCard } from "@/lib/types";

type LeaderboardEntry = {
  card: PublicCard;
  score: number;
  errorRate: number;
  attempts: number;
};

type LeaderboardResponse = {
  entries: LeaderboardEntry[];
};

const medals = ["🥇", "🥈", "🥉"];

function percent(value: number) {
  return `${Math.round(value * 100)}%`;
}

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadLeaderboard() {
      try {
        const response = await fetch("/api/leaderboard", {
          cache: "no-store",
        });
        const data = (await response.json()) as LeaderboardResponse & {
          error?: string;
        };

        if (!response.ok) {
          throw new Error(data.error ?? "Could not load the leaderboard");
        }

        setEntries(data.entries);
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load the leaderboard",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadLeaderboard();
  }, []);

  return (
    <main className="min-h-screen bg-[#07080d] px-4 pb-6 pt-5 text-white">
      <div className="mx-auto w-full max-w-[430px]">
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-2xl font-black tracking-tight">
              Today's Most Deceptive Top 10
            </p>
            <p className="mt-1 text-xs font-semibold text-zinc-500">
              Ranked by error rate, practice value, and completion
            </p>
          </div>
          <TopMenu />
        </header>

        {loading ? (
          <CenteredState title="Building the leaderboard" detail="Syncing today's practice data" />
        ) : error ? (
          <CenteredState title="Could not load" detail={error} />
        ) : entries.length === 0 ? (
          <CenteredState title="No leaderboard yet" detail="Check back after more people practice" />
        ) : (
          <section className="space-y-3">
            {entries.map((entry, index) => (
              <LeaderboardCard
                key={entry.card.id}
                entry={entry}
                rank={index + 1}
              />
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

function LeaderboardCard({
  entry,
  rank,
}: {
  entry: LeaderboardEntry;
  rank: number;
}) {
  const scorePercent = Math.round(entry.score * 100);

  return (
    <article className="rounded-[24px] border border-white/10 bg-white/[0.045] p-4 shadow-2xl shadow-black/20">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-black/25 text-lg font-black text-zinc-100">
          {rank <= 3 ? medals[rank - 1] : rank}
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-white/10 bg-white/10 px-2.5 py-1 text-xs font-black text-zinc-200">
              {CATEGORY_LABELS[entry.card.category]}
            </span>
            {rank === 1 ? (
              <span className="rounded-full border border-amber-300/30 bg-amber-400/15 px-2.5 py-1 text-xs font-black text-amber-100">
                Most deceptive today
              </span>
            ) : null}
          </div>
          <h2 className="text-base font-black leading-snug text-zinc-50">
            {entry.card.title}
          </h2>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <Metric label="Error rate" value={`${percent(entry.errorRate)} fooled`} />
        <Metric label="Attempts" value={`${entry.attempts} people`} />
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-xs font-bold text-zinc-400">
          <span>Practice value score</span>
          <span className="rounded-full bg-cyan-300/15 px-2 py-1 text-cyan-100">
            {scorePercent}
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-cyan-300"
            style={{ width: `${scorePercent}%` }}
          />
        </div>
      </div>
    </article>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/20 p-3">
      <p className="text-xs font-bold text-zinc-500">{label}</p>
      <p className="mt-1 text-sm font-black text-zinc-100">{value}</p>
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

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { AdminCard } from "@/lib/admin-cards";

const verdictOptions = ["real", "fake", "satire", "misleading"] as const;
const categoryOptions = [
  "politics",
  "tech",
  "entertainment",
  "finance",
  "health",
  "history",
  "ai_image",
  "society",
  "science",
] as const;
const statusOptions = ["draft", "reviewed", "published"] as const;

type Filters = {
  status: string;
  verdict: string;
  category: string;
  sensitive: string;
};

function summarize(value: string | null) {
  if (!value) {
    return "--";
  }

  return value.length > 36 ? `${value.slice(0, 36)}...` : value;
}

export function AdminCardsPage() {
  const [cards, setCards] = useState<AdminCard[]>([]);
  const [filters, setFilters] = useState<Filters>({
    status: "",
    verdict: "",
    category: "",
    sensitive: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      }
    });

    return params.toString();
  }, [filters]);

  useEffect(() => {
    let cancelled = false;

    async function loadCards() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/admin/cards${query ? `?${query}` : ""}`,
          { cache: "no-store" },
        );
        const data = (await response.json()) as {
          cards?: AdminCard[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(data.error ?? "Could not load cards");
        }

        if (!cancelled) {
          setCards(data.cards ?? []);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load cards",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCards();

    return () => {
      cancelled = true;
    };
  }, [query]);

  function updateFilter(key: keyof Filters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <main className="min-h-screen bg-[#f4f6f8] px-4 py-6 text-zinc-950">
      <div className="mx-auto w-full max-w-7xl">
        <header className="flex flex-col gap-4 border-b border-zinc-200 pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight">
              Content Review Admin
            </h1>
            <p className="mt-1 text-sm font-semibold text-zinc-500">
              draft → reviewed → published
            </p>
          </div>
          <Link
            className="inline-flex h-10 items-center justify-center rounded-md bg-zinc-950 px-4 text-sm font-black text-white transition hover:bg-zinc-800"
            href="/admin/cards/new"
          >
            New card
          </Link>
        </header>

        <section className="grid gap-3 py-5 md:grid-cols-4">
          <FilterSelect
            label="status"
            value={filters.status}
            options={statusOptions}
            onChange={(value) => updateFilter("status", value)}
          />
          <FilterSelect
            label="verdict"
            value={filters.verdict}
            options={verdictOptions}
            onChange={(value) => updateFilter("verdict", value)}
          />
          <FilterSelect
            label="category"
            value={filters.category}
            options={categoryOptions}
            onChange={(value) => updateFilter("category", value)}
          />
          <FilterSelect
            label="sensitive"
            value={filters.sensitive}
            options={["true", "false"]}
            onChange={(value) => updateFilter("sensitive", value)}
          />
        </section>

        {error ? (
          <p className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">
            {error}
          </p>
        ) : null}

        <section className="overflow-x-auto rounded-lg border border-zinc-200 bg-white shadow-sm">
          <table className="min-w-[1100px] w-full border-collapse text-left text-sm">
            <thead className="bg-zinc-100 text-xs uppercase text-zinc-500">
              <tr>
                <Th>id</Th>
                <Th>Title</Th>
                <Th>verdict</Th>
                <Th>category</Th>
                <Th>difficulty</Th>
                <Th>status</Th>
                <Th>sensitive</Th>
                <Th>publishDate</Th>
                <Th>agentNote</Th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td className="px-4 py-8 text-center font-semibold" colSpan={9}>
                    Loading
                  </td>
                </tr>
              ) : cards.length === 0 ? (
                <tr>
                  <td className="px-4 py-8 text-center font-semibold" colSpan={9}>
                    No matching cards
                  </td>
                </tr>
              ) : (
                cards.map((card) => (
                  <tr
                    key={card.id}
                    className={`border-t border-zinc-100 ${
                      card.sensitive
                        ? "border-l-4 border-l-rose-500 bg-rose-50/70"
                        : "bg-white"
                    }`}
                  >
                    <Td>
                      <Link className="font-black text-cyan-700" href={`/admin/cards/${card.id}`}>
                        #{card.id}
                      </Link>
                    </Td>
                    <Td>
                      <Link className="font-bold text-zinc-950 hover:text-cyan-700" href={`/admin/cards/${card.id}`}>
                        {card.title}
                      </Link>
                      {card.sensitive ? (
                        <p className="mt-1 inline-flex items-center gap-1 rounded-md border border-rose-200 bg-white px-2 py-1 text-xs font-black text-rose-700">
                          <span aria-hidden="true">!</span>
                          Sensitive category. Review carefully.
                        </p>
                      ) : null}
                    </Td>
                    <Td>{card.verdict}</Td>
                    <Td>{card.category}</Td>
                    <Td>{card.difficulty}</Td>
                    <Td>
                      <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-black">
                        {card.status}
                      </span>
                    </Td>
                    <Td>{card.sensitive ? "true" : "false"}</Td>
                    <Td>{card.publishDate}</Td>
                    <Td>{summarize(card.agentNote)}</Td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-xs font-black uppercase text-zinc-500">{label}</span>
      <select
        className="mt-1 h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-bold outline-none focus:border-cyan-600"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">All</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="px-4 py-3 font-black">{children}</th>;
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="max-w-[340px] px-4 py-3 align-top">{children}</td>;
}

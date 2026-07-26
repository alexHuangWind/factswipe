"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";
import type { AdminCard, AdminCardInput } from "@/lib/admin-cards";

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

type FormState = AdminCardInput;

function todayDate() {
  return new Date().toLocaleDateString("sv-SE");
}

function blankForm(): FormState {
  return {
    title: "",
    summary: "",
    imageUrl: "",
    imageCredit: "Training illustration, not news evidence",
    verdict: "real",
    category: "society",
    difficulty: 2,
    sourceName: "",
    sourceUrl: "",
    evidence: "",
    misleadingPoints: "",
    tip: "",
    status: "draft",
    sensitive: false,
    publishDate: todayDate(),
    agentNote: "",
  };
}

function formFromCard(card: AdminCard): FormState {
  return {
    title: card.title,
    summary: card.summary,
    imageUrl: card.imageUrl,
    imageCredit: card.imageCredit,
    verdict: card.verdict,
    category: card.category,
    difficulty: card.difficulty,
    sourceName: card.sourceName,
    sourceUrl: card.sourceUrl,
    evidence: card.evidence,
    misleadingPoints: card.misleadingPoints,
    tip: card.tip,
    status: card.status,
    sensitive: card.sensitive,
    publishDate: card.publishDate,
    agentNote: card.agentNote ?? "",
  };
}

export function CardEditor({
  cardId,
  mode,
}: {
  cardId?: number;
  mode: "new" | "edit";
}) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => blankForm());
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  useEffect(() => {
    if (mode !== "edit" || !cardId) {
      return;
    }

    let cancelled = false;

    async function loadCard() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`/api/admin/cards/${cardId}`, {
          cache: "no-store",
        });
        const data = (await response.json()) as {
          card?: AdminCard;
          error?: string;
        };

        if (!response.ok || !data.card) {
          throw new Error(data.error ?? "Could not load card");
        }

        if (!cancelled) {
          setForm(formFromCard(data.card));
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error ? loadError.message : "Could not load card",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadCard();

    return () => {
      cancelled = true;
    };
  }, [cardId, mode]);

  useEffect(() => {
    setImageLoadFailed(false);
  }, [form.imageUrl]);

  const nextAction = useMemo(() => {
    if (mode === "new") {
      return null;
    }

    if (form.status === "draft") {
      return { status: "reviewed" as const, label: "Mark reviewed" };
    }

    if (form.status === "reviewed") {
      return { status: "published" as const, label: "Publish" };
    }

    return { status: "draft" as const, label: "Return to draft" };
  }, [form.status, mode]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(nextStatus = form.status) {
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload: FormState = {
        ...form,
        status: mode === "new" ? "draft" : nextStatus,
      };
      const response = await fetch(
        mode === "new" ? "/api/admin/cards" : `/api/admin/cards/${cardId}`,
        {
          method: mode === "new" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json()) as {
        card?: AdminCard;
        error?: string;
      };

      if (!response.ok || !data.card) {
        throw new Error(data.error ?? "Could not save card");
      }

      setForm(formFromCard(data.card));
      setNotice("Saved");

      if (mode === "new") {
        router.replace(`/admin/cards/${data.card.id}`);
      }
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Could not save card",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await save();
  }

  async function deleteCard() {
    if (!cardId || !window.confirm("Delete this card?")) {
      return;
    }

    setDeleting(true);
    setError("");

    try {
      const response = await fetch(`/api/admin/cards/${cardId}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Could not delete card");
      }

      router.push("/admin");
    } catch (deleteError) {
      setError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete card",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f6f8] px-4 py-6 text-zinc-950">
      <div className="mx-auto w-full max-w-5xl">
        <header className="flex flex-col gap-4 border-b border-zinc-200 pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <Link className="text-sm font-black text-cyan-700" href="/admin">
              Back to list
            </Link>
            <h1 className="mt-2 text-2xl font-black tracking-tight">
              {mode === "new" ? "New card" : `Edit card #${cardId}`}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {nextAction ? (
              <button
                className="h-10 rounded-md bg-cyan-700 px-4 text-sm font-black text-white transition hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={saving || loading}
                type="button"
                onClick={() => void save(nextAction.status)}
              >
                {nextAction.label}
              </button>
            ) : null}
            {mode === "edit" ? (
              <button
                className="h-10 rounded-md border border-rose-300 bg-white px-4 text-sm font-black text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={deleting || saving || loading}
                type="button"
                onClick={() => void deleteCard()}
              >
                {deleting ? "Deleting" : "Delete"}
              </button>
            ) : null}
          </div>
        </header>

        {loading ? (
          <p className="mt-6 rounded-lg border border-zinc-200 bg-white p-4 font-bold">
            Loading
          </p>
        ) : (
          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
            {error ? (
              <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-bold text-rose-700">
                {error}
              </p>
            ) : null}
            {notice ? (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700">
                {notice}
              </p>
            ) : null}

            {form.sensitive ? (
              <p className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm font-black text-rose-700">
                ! Sensitive category. Review carefully.
              </p>
            ) : null}

            <section className="grid gap-4 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm md:grid-cols-2">
              <TextInput label="Title" value={form.title} onChange={(value) => update("title", value)} />
              <TextInput label="publishDate" value={form.publishDate} type="date" onChange={(value) => update("publishDate", value)} />
              <Textarea label="Summary" value={form.summary} onChange={(value) => update("summary", value)} />
              <Textarea label="agentNote" value={form.agentNote ?? ""} onChange={(value) => update("agentNote", value)} />
              <div className="grid gap-3 md:col-span-2 md:grid-cols-[minmax(0,1fr)_minmax(240px,480px)] md:items-start">
                <TextInput label="imageUrl" value={form.imageUrl} onChange={(value) => update("imageUrl", value)} />
                <ImagePreview
                  failed={imageLoadFailed}
                  imageUrl={form.imageUrl}
                  onError={() => setImageLoadFailed(true)}
                  onLoad={() => setImageLoadFailed(false)}
                />
              </div>
              <TextInput label="imageCredit" value={form.imageCredit} onChange={(value) => update("imageCredit", value)} />
              <SelectInput label="verdict" value={form.verdict} options={verdictOptions} onChange={(value) => update("verdict", value as FormState["verdict"])} />
              <SelectInput label="category" value={form.category} options={categoryOptions} onChange={(value) => update("category", value as FormState["category"])} />
              <TextInput label="difficulty" value={String(form.difficulty)} type="number" min={1} max={5} onChange={(value) => update("difficulty", Number(value))} />
              <label className="flex items-center gap-3 rounded-md border border-zinc-200 px-3 py-2">
                <input
                  checked={form.sensitive}
                  className="h-5 w-5 accent-rose-600"
                  type="checkbox"
                  onChange={(event) => update("sensitive", event.target.checked)}
                />
                <span className="text-sm font-black">sensitive</span>
              </label>
              <TextInput label="sourceName" value={form.sourceName} onChange={(value) => update("sourceName", value)} />
              <TextInput label="sourceUrl" value={form.sourceUrl} onChange={(value) => update("sourceUrl", value)} />
              <Textarea label="evidence" value={form.evidence} onChange={(value) => update("evidence", value)} />
              <Textarea label="misleadingPoints" value={form.misleadingPoints} onChange={(value) => update("misleadingPoints", value)} />
              <Textarea label="tip" value={form.tip} onChange={(value) => update("tip", value)} />
              <label className="block">
                <span className="text-sm font-black text-zinc-700">status</span>
                <input
                  className="mt-1 h-10 w-full rounded-md border border-zinc-200 bg-zinc-100 px-3 text-sm font-bold text-zinc-600"
                  value={form.status}
                  readOnly
                />
              </label>
            </section>

            <div className="flex flex-wrap gap-2">
              <button
                className="h-10 rounded-md bg-zinc-950 px-4 text-sm font-black text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={saving}
                type="submit"
              >
                {saving ? "Saving" : "Save"}
              </button>
              <Link
                className="inline-flex h-10 items-center justify-center rounded-md border border-zinc-300 bg-white px-4 text-sm font-black text-zinc-700 transition hover:bg-zinc-50"
                href="/admin"
              >
                Back to list
              </Link>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

function ImagePreview({
  failed,
  imageUrl,
  onError,
  onLoad,
}: {
  failed: boolean;
  imageUrl: string;
  onError: () => void;
  onLoad: () => void;
}) {
  const previewUrl = imageUrl.trim();
  const canShowImage = previewUrl.length > 0 && !failed;

  return (
    <div className="w-full max-w-[480px]">
      <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
        {canShowImage ? (
          <img
            alt="Card image preview"
            className="block h-auto w-full object-contain"
            src={previewUrl}
            onError={onError}
            onLoad={onLoad}
          />
        ) : (
          <div className="flex min-h-36 items-center justify-center px-4 py-8 text-sm font-black text-zinc-500">
            No image
          </div>
        )}
      </div>
      <p className="mt-2 text-xs font-bold text-zinc-500">
        Training illustration, not news evidence
      </p>
    </div>
  );
}

function TextInput({
  label,
  value,
  type = "text",
  min,
  max,
  onChange,
}: {
  label: string;
  value: string;
  type?: string;
  min?: number;
  max?: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-black text-zinc-700">{label}</span>
      <input
        className="mt-1 h-10 w-full rounded-md border border-zinc-300 px-3 text-sm font-semibold outline-none focus:border-cyan-600"
        value={value}
        type={type}
        min={min}
        max={max}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function SelectInput({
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
      <span className="text-sm font-black text-zinc-700">{label}</span>
      <select
        className="mt-1 h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm font-semibold outline-none focus:border-cyan-600"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="text-sm font-black text-zinc-700">{label}</span>
      <textarea
        className="mt-1 min-h-28 w-full resize-y rounded-md border border-zinc-300 px-3 py-2 text-sm font-semibold outline-none focus:border-cyan-600"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

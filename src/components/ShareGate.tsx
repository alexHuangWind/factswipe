"use client";

import { useState } from "react";

export function ShareGate({
  onShare,
  error,
}: {
  onShare: () => Promise<void> | void;
  error?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section className="flex flex-1 flex-col justify-center">
      <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-4 text-center shadow-2xl shadow-black/30">
        {!imageFailed ? (
          <div className="mb-6 overflow-hidden rounded-3xl border border-white/10 bg-black/20">
            <img
              alt=""
              className="aspect-video w-full object-cover"
              src="/illustrations/all-caught-up.webp"
              onError={() => setImageFailed(true)}
            />
          </div>
        ) : null}

        <div className="px-2 pb-2">
          <h1 className="text-3xl font-black tracking-tight">100 today — you&apos;re on fire 🔥</h1>
          <p className="mt-4 text-base font-semibold leading-7 text-zinc-400">
            Share FactSwipe to unlock the next 100. Challenge a friend to beat your score.
          </p>
          <button
            className="mt-7 inline-flex h-12 items-center justify-center rounded-2xl border border-cyan-300/35 bg-cyan-300/15 px-6 text-sm font-black text-cyan-50 transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            disabled={busy}
            type="button"
            onClick={async () => {
              setBusy(true);
              try {
                await onShare();
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Opening share…" : "Share to keep going"}
          </button>
          {error ? (
            <p className="mt-3 text-sm font-semibold text-rose-300">{error}</p>
          ) : null}
        </div>
      </div>
    </section>
  );
}

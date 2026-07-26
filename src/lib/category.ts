import type { Category } from "@/lib/types";

export const CATEGORY_LABELS: Record<Category, string> = {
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

export const CATEGORY_TIPS: Record<Category, string> = {
  politics: "Check original sources and publication timing to avoid misleading excerpts.",
  tech: "Watch for inflated specs and concept-heavy framing; verify with official releases or trusted reporting.",
  entertainment: "Be wary of screenshots and secondhand claims; look for a traceable source.",
  finance: "For returns, stock moves, and regulatory claims, find the authoritative filing first.",
  health: "Health claims need institutional sources and clear study scope, not just a headline.",
  history: "Historical claims often mix dates and figures; verify the timeline first.",
  ai_image: "Inspect lighting, text, hands, and source notes, then check where the image first appeared.",
  society: "Confirm the location, time, and publisher before treating a social incident as current.",
  science: "Scientific discoveries need the research institution, methods, and independent coverage.",
};

import type { SourceType } from "./lib/types";

export type AgentSource = {
  name: string;
  type: SourceType;
  feedUrl: string;
  trustedDomains: string[];
  maxItems: number;
};

// Focused on New Zealand / Australia + surprising-but-true facts.
// Heavy US-political satire (Onion/Bee/ClickHole/Reductress/Hard Times) and the
// US-political fact-check firehose were dropped: off-target for an AU/NZ audience
// and that content can't be illustrated by the image backend (political/violence
// prompts get rejected). Feed availability verified 2026-06.
export const sources: AgentSource[] = [
  // --- New Zealand (real) ---
  {
    name: "RNZ National",
    type: "news",
    feedUrl: "https://www.rnz.co.nz/rss/national.xml",
    trustedDomains: ["rnz.co.nz"],
    maxItems: 25,
  },
  {
    name: "RNZ Politics",
    type: "news",
    feedUrl: "https://www.rnz.co.nz/rss/political.xml",
    trustedDomains: ["rnz.co.nz"],
    maxItems: 12,
  },
  {
    name: "The Spinoff",
    type: "news",
    feedUrl: "https://thespinoff.co.nz/feed",
    trustedDomains: ["thespinoff.co.nz"],
    maxItems: 15,
  },
  // --- Australia (real) ---
  {
    name: "ABC News (Australia)",
    type: "news",
    feedUrl: "https://www.abc.net.au/news/feed/51120/rss.xml",
    trustedDomains: ["abc.net.au"],
    maxItems: 25,
  },
  {
    name: "The Guardian (Australia)",
    type: "news",
    feedUrl: "https://www.theguardian.com/australia-news/rss",
    trustedDomains: ["theguardian.com"],
    maxItems: 20,
  },
  {
    name: "The Conversation (AU)",
    type: "news",
    feedUrl: "https://theconversation.com/au/articles.atom",
    trustedDomains: ["theconversation.com"],
    maxItems: 20,
  },
  // --- International (real, kept for surprising world stories) ---
  {
    name: "BBC News",
    type: "news",
    feedUrl: "https://feeds.bbci.co.uk/news/rss.xml",
    trustedDomains: ["bbc.com", "bbc.co.uk", "bbci.co.uk"],
    maxItems: 18,
  },
  {
    name: "BBC World",
    type: "news",
    feedUrl: "https://feeds.bbci.co.uk/news/world/rss.xml",
    trustedDomains: ["bbc.com", "bbc.co.uk", "bbci.co.uk"],
    maxItems: 12,
  },
  // --- Surprising-but-true facts & obscure knowledge (real) ---
  {
    name: "Smithsonian Smart News",
    type: "news",
    feedUrl: "https://www.smithsonianmag.com/rss/smart-news/",
    trustedDomains: ["smithsonianmag.com"],
    maxItems: 20,
  },
  {
    name: "Atlas Obscura",
    type: "news",
    feedUrl: "https://www.atlasobscura.com/feeds/latest",
    trustedDomains: ["atlasobscura.com"],
    maxItems: 15,
  },
  {
    name: "Live Science",
    type: "news",
    feedUrl: "https://www.livescience.com/feeds/all",
    trustedDomains: ["livescience.com"],
    maxItems: 15,
  },
  {
    name: "ScienceAlert",
    type: "news",
    feedUrl: "https://www.sciencealert.com/feed",
    trustedDomains: ["sciencealert.com"],
    maxItems: 10,
  },
  // --- Fact-check (real debunked claims → fake/misleading), trimmed ---
  {
    name: "Snopes",
    type: "factcheck",
    feedUrl: "https://www.snopes.com/feed/",
    trustedDomains: ["snopes.com"],
    maxItems: 10,
  },
  {
    name: "Lead Stories",
    type: "factcheck",
    feedUrl: "https://leadstories.com/atom.xml",
    trustedDomains: ["leadstories.com"],
    maxItems: 8,
  },
  // --- Satire (self-declared, Australian) ---
  {
    name: "The Shovel",
    type: "satire",
    feedUrl: "https://www.theshovel.com.au/feed/",
    trustedDomains: ["theshovel.com.au"],
    maxItems: 15,
  },
];

export const trustedDomains = sources.flatMap((source) => source.trustedDomains);

export function isTrustedUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return trustedDomains.some((domain) => {
      const clean = domain.toLowerCase().replace(/^www\./, "");
      return host === clean || host.endsWith(`.${clean}`);
    });
  } catch {
    return false;
  }
}

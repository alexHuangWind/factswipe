export const verdicts = ["real", "fake", "satire", "misleading"] as const;
export const categories = [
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
export const sourceTypes = ["news", "factcheck", "satire"] as const;
export const imageMotifs = [
  "ballot",
  "vote",
  "government",
  "court",
  "gavel",
  "money",
  "chart",
  "bank",
  "vaccine",
  "hospital",
  "virus",
  "globe",
  "war",
  "flag",
  "satellite",
  "rocket",
  "ai_chip",
  "robot",
  "screen",
  "camera",
  "microphone",
  "fire",
  "storm",
  "trophy",
  "film",
  "music",
  "book",
  "building",
  "car",
  "plane",
  "ship",
  "sports_ball",
  "crowd",
  "megaphone",
  "magnifier",
] as const;

export type Verdict = (typeof verdicts)[number];
export type Category = (typeof categories)[number];
export type SourceType = (typeof sourceTypes)[number];
export type ImageMotif = (typeof imageMotifs)[number];

export type RssItem = {
  title: string;
  link: string;
  pubDate?: string;
  description?: string;
};

export type PipelineItem = {
  title: string;
  summary: string;
  verdict: Verdict;
  category: Category;
  difficulty: number;
  sourceName: string;
  sourceUrl: string;
  evidence: string;
  misleadingPoints: string;
  tip: string;
  sourceType: SourceType;
  rawUrl: string;
  confidence?: number;
  sensitive?: boolean;
  agentNote?: string;
  imageUrl?: string;
  imageCredit?: string;
  imageKeywords?: string[];
  imageMotif?: ImageMotif;
};

export type CollectedFile = {
  date: string;
  generatedAt: string;
  items: PipelineItem[];
};

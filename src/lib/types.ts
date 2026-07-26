export type Guess = "real" | "fake";

export type Verdict = "real" | "fake" | "satire" | "misleading";

export type Category =
  | "politics"
  | "tech"
  | "entertainment"
  | "finance"
  | "health"
  | "history"
  | "ai_image"
  | "society"
  | "science";

export type PublicCard = {
  id: number;
  title: string;
  summary: string;
  imageUrl: string | null;
  imageCredit: string | null;
  category: Category;
  difficulty: number;
  sensitive: boolean;
  publishDate: string;
};

export type JudgmentResult = {
  correct: boolean | null;
  verdict: Verdict;
  evidence: string;
  misleadingPoints: string;
  tip: string;
  sourceName: string;
  sourceUrl: string;
};

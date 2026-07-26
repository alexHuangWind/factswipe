import { relations, sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const verdictValues = ["real", "fake", "satire", "misleading"] as const;
export const categoryValues = [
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
export const statusValues = ["draft", "reviewed", "published"] as const;
export const guessValues = ["real", "fake", "skip"] as const;

export type Verdict = (typeof verdictValues)[number];
export type Category = (typeof categoryValues)[number];
export type CardStatus = (typeof statusValues)[number];
export type Guess = (typeof guessValues)[number];

export const cards = sqliteTable(
  "cards",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    imageUrl: text("imageUrl").notNull(),
    imageCredit: text("imageCredit").notNull(),
    verdict: text("verdict", { enum: verdictValues }).notNull(),
    category: text("category", { enum: categoryValues }).notNull(),
    difficulty: integer("difficulty").notNull(),
    sourceName: text("sourceName").notNull(),
    sourceUrl: text("sourceUrl").notNull(),
    evidence: text("evidence").notNull(),
    misleadingPoints: text("misleadingPoints").notNull(),
    tip: text("tip").notNull(),
    status: text("status", { enum: statusValues }).notNull(),
    sensitive: integer("sensitive", { mode: "boolean" }).notNull(),
    publishDate: text("publishDate").notNull(),
    createdAt: text("createdAt")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    agentNote: text("agentNote"),
  },
  (table) => [
    index("cards_publishDate_status_idx").on(table.publishDate, table.status),
  ],
);

export const judgments = sqliteTable(
  "judgments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("userId").notNull(),
    cardId: integer("cardId")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    guess: text("guess", { enum: guessValues }).notNull(),
    correct: integer("correct", { mode: "boolean" }),
    timeSpentMs: integer("timeSpentMs").notNull(),
    viewedExplanation: integer("viewedExplanation", { mode: "boolean" })
      .notNull()
      .default(false),
    createdAt: text("createdAt")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("judgments_userId_cardId_unique").on(table.userId, table.cardId),
    index("judgments_userId_createdAt_idx").on(table.userId, table.createdAt),
  ],
);

export const cardFeedback = sqliteTable(
  "cardFeedback",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: text("userId").notNull(),
    cardId: integer("cardId")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    valuable: integer("valuable", { mode: "boolean" }).notNull(),
    createdAt: text("createdAt")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("cardFeedback_userId_cardId_unique").on(
      table.userId,
      table.cardId,
    ),
  ],
);

export const cardsRelations = relations(cards, ({ many }) => ({
  judgments: many(judgments),
  feedback: many(cardFeedback),
}));

export const judgmentsRelations = relations(judgments, ({ one }) => ({
  card: one(cards, {
    fields: [judgments.cardId],
    references: [cards.id],
  }),
}));

export const cardFeedbackRelations = relations(cardFeedback, ({ one }) => ({
  card: one(cards, {
    fields: [cardFeedback.cardId],
    references: [cards.id],
  }),
}));

CREATE TABLE `cardFeedback` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` text NOT NULL,
	`cardId` integer NOT NULL,
	`valuable` integer NOT NULL,
	`createdAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`cardId`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cardFeedback_userId_cardId_unique` ON `cardFeedback` (`userId`,`cardId`);--> statement-breakpoint
CREATE TABLE `cards` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`summary` text NOT NULL,
	`imageUrl` text NOT NULL,
	`imageCredit` text NOT NULL,
	`verdict` text NOT NULL,
	`category` text NOT NULL,
	`difficulty` integer NOT NULL,
	`sourceName` text NOT NULL,
	`sourceUrl` text NOT NULL,
	`evidence` text NOT NULL,
	`misleadingPoints` text NOT NULL,
	`tip` text NOT NULL,
	`status` text NOT NULL,
	`sensitive` integer NOT NULL,
	`publishDate` text NOT NULL,
	`createdAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`agentNote` text
);
--> statement-breakpoint
CREATE INDEX `cards_publishDate_status_idx` ON `cards` (`publishDate`,`status`);--> statement-breakpoint
CREATE TABLE `judgments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`userId` text NOT NULL,
	`cardId` integer NOT NULL,
	`guess` text NOT NULL,
	`correct` integer,
	`timeSpentMs` integer NOT NULL,
	`viewedExplanation` integer DEFAULT false NOT NULL,
	`createdAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`cardId`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `judgments_userId_cardId_unique` ON `judgments` (`userId`,`cardId`);--> statement-breakpoint
CREATE INDEX `judgments_userId_createdAt_idx` ON `judgments` (`userId`,`createdAt`);
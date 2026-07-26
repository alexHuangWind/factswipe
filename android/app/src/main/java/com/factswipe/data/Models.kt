package com.factswipe.data

enum class Guess(val wireValue: String) {
    Real("real"),
    Fake("fake"),
    Skip("skip"),
}

enum class Verdict(val label: String) {
    Real("True"),
    Fake("False"),
    Satire("Satire"),
    Misleading("Misleading"),
}

enum class Category(val wireValue: String, val label: String, val tip: String) {
    Politics("politics", "Politics", "Check original sources and publication timing to avoid misleading excerpts."),
    Tech("tech", "Tech", "Watch for inflated specs and concept-heavy framing; verify with official releases or trusted reporting."),
    Entertainment("entertainment", "Entertainment", "Be wary of screenshots and secondhand claims; look for a traceable source."),
    Finance("finance", "Finance", "For returns, stock moves, and regulatory claims, find the authoritative filing first."),
    Health("health", "Health", "Health claims need institutional sources and clear study scope, not just a headline."),
    History("history", "History", "Historical claims often mix dates and figures; verify the timeline first."),
    AiImage("ai_image", "AI Image", "Inspect lighting, text, hands, and source notes, then check where the image first appeared."),
    Society("society", "Society", "Confirm the location, time, and publisher before treating a social incident as current."),
    Science("science", "Science", "Scientific discoveries need the research institution, methods, and independent coverage."),
}

data class CardFeed(
    val cards: List<Card>,
    val remaining: Int,
)

data class Card(
    val id: Int,
    val title: String,
    val summary: String,
    val imageUrl: String?,
    val imageCredit: String?,
    val category: Category,
    val difficulty: Int,
    val sensitive: Boolean,
    val publishDate: String,
)

data class JudgmentResult(
    val correct: Boolean?,
    val verdict: Verdict,
    val evidence: String,
    val misleadingPoints: String,
    val tip: String,
    val sourceName: String,
    val sourceUrl: String,
)

data class LeaderboardEntry(
    val card: Card,
    val score: Double,
    val errorRate: Double,
    val attempts: Int,
)

data class UserStats(
    val todayAccuracy: Double?,
    val streak: Int,
    val totalJudged: Int,
    val weakestCategory: Category?,
)

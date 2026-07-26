package com.factswipe.data.remote

import com.factswipe.data.Card
import com.factswipe.data.CardFeed
import com.factswipe.data.Category
import com.factswipe.data.JudgmentResult
import com.factswipe.data.LeaderboardEntry
import com.factswipe.data.UserStats
import com.factswipe.data.Verdict
import com.google.gson.annotations.SerializedName

data class CardsResponseDto(
    val cards: List<CardDto>,
    val remaining: Int,
) {
    fun toModel() = CardFeed(cards.map { it.toModel() }, remaining)
}

data class CardDto(
    val id: Int,
    val title: String,
    val summary: String,
    val imageUrl: String?,
    val imageCredit: String?,
    val category: String,
    val difficulty: Int,
    val sensitive: Boolean,
    val publishDate: String,
) {
    fun toModel() = Card(
        id = id,
        title = title,
        summary = summary,
        imageUrl = imageUrl,
        imageCredit = imageCredit,
        category = category.toCategory(),
        difficulty = difficulty,
        sensitive = sensitive,
        publishDate = publishDate,
    )
}

data class JudgmentRequestDto(
    val userId: String,
    val cardId: Int,
    val guess: String,
    val timeSpentMs: Long,
)

data class JudgmentResponseDto(
    val correct: Boolean?,
    val verdict: String,
    val evidence: String,
    val misleadingPoints: String,
    val tip: String,
    val sourceName: String,
    val sourceUrl: String,
) {
    fun toModel() = JudgmentResult(
        correct = correct,
        verdict = verdict.toVerdict(),
        evidence = evidence,
        misleadingPoints = misleadingPoints,
        tip = tip,
        sourceName = sourceName,
        sourceUrl = sourceUrl,
    )
}

data class FeedbackRequestDto(val userId: String, val cardId: Int, val valuable: Boolean)
data class FeedbackResponseDto(val ok: Boolean)

data class LeaderboardResponseDto(val entries: List<LeaderboardEntryDto>)

data class LeaderboardEntryDto(
    val card: CardDto,
    val score: Double,
    val errorRate: Double,
    val attempts: Int,
) {
    fun toModel() = LeaderboardEntry(card.toModel(), score, errorRate, attempts)
}

data class StatsResponseDto(
    val todayAccuracy: Double?,
    val streak: Int,
    val totalJudged: Int,
    val weakestCategory: String?,
) {
    fun toModel() = UserStats(
        todayAccuracy = todayAccuracy,
        streak = streak,
        totalJudged = totalJudged,
        weakestCategory = weakestCategory?.toCategory(),
    )
}

private fun String.toCategory(): Category =
    Category.entries.firstOrNull { it.wireValue == this } ?: Category.Society

private fun String.toVerdict(): Verdict = when (this) {
    "real" -> Verdict.Real
    "fake" -> Verdict.Fake
    "satire" -> Verdict.Satire
    "misleading" -> Verdict.Misleading
    else -> Verdict.Misleading
}

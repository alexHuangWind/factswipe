package com.factswipe.viewmodel

import com.factswipe.data.Card
import com.factswipe.data.CardFeed
import com.factswipe.data.Category
import com.factswipe.data.Guess
import com.factswipe.data.JudgmentResult
import com.factswipe.data.LeaderboardEntry
import com.factswipe.data.UserStats
import com.factswipe.data.Verdict
import com.factswipe.data.repository.FactSwipeRepository

class FakeRepository : FactSwipeRepository {
    var cards: List<Card> = emptyList()
    var remaining = 0
    var judgment = JudgmentResult(true, Verdict.Real, "Evidence", "Hook", "Tip", "Source", "https://example.com")
    var stats = UserStats(null, 0, 0, null)
    var lastGuess: Guess? = null
    var feedback: Boolean? = null

    override suspend fun userId(): String = "test-user"
    override suspend fun cardFeed(limit: Int): CardFeed = CardFeed(cards, remaining)

    override suspend fun submitJudgment(
        cardId: Int,
        guess: Guess,
        timeSpentMs: Long,
    ): JudgmentResult {
        lastGuess = guess
        return judgment
    }

    override suspend fun sendFeedback(cardId: Int, valuable: Boolean) {
        feedback = valuable
    }

    override suspend fun leaderboard(date: String?): List<LeaderboardEntry> = emptyList()
    override suspend fun stats(): UserStats = stats
}

fun testCard(id: Int = 1): Card = Card(
    id = id,
    title = "Title $id",
    summary = "Summary",
    imageUrl = null,
    imageCredit = null,
    category = Category.Tech,
    difficulty = 3,
    sensitive = false,
    publishDate = "2026-06-13",
)

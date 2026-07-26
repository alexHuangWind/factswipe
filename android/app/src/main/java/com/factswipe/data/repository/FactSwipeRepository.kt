package com.factswipe.data.repository

import com.factswipe.data.Card
import com.factswipe.data.CardFeed
import com.factswipe.data.Guess
import com.factswipe.data.JudgmentResult
import com.factswipe.data.LeaderboardEntry
import com.factswipe.data.UserStats
import com.factswipe.data.local.StatsCacheStore
import com.factswipe.data.local.UserStore
import com.factswipe.data.remote.ApiService
import com.factswipe.data.remote.FeedbackRequestDto
import com.factswipe.data.remote.JudgmentRequestDto

interface FactSwipeRepository {
    suspend fun userId(): String
    suspend fun cardFeed(limit: Int = 30): CardFeed
    suspend fun submitJudgment(cardId: Int, guess: Guess, timeSpentMs: Long): JudgmentResult
    suspend fun sendFeedback(cardId: Int, valuable: Boolean)
    suspend fun leaderboard(date: String? = null): List<LeaderboardEntry>
    suspend fun stats(): UserStats
}

class DefaultFactSwipeRepository(
    private val api: ApiService,
    private val userStore: UserStore,
    private val statsCacheStore: StatsCacheStore,
) : FactSwipeRepository {
    override suspend fun userId(): String = userStore.getUserId()

    override suspend fun cardFeed(limit: Int): CardFeed =
        api.getCardFeed(userId(), limit).toModel()

    override suspend fun submitJudgment(
        cardId: Int,
        guess: Guess,
        timeSpentMs: Long,
    ): JudgmentResult {
        val request = JudgmentRequestDto(userId(), cardId, guess.wireValue, timeSpentMs)
        return api.submitJudgment(request).toModel()
    }

    override suspend fun sendFeedback(cardId: Int, valuable: Boolean) {
        api.sendFeedback(FeedbackRequestDto(userId(), cardId, valuable))
    }

    override suspend fun leaderboard(date: String?): List<LeaderboardEntry> =
        api.getLeaderboard(date).entries.map { it.toModel() }

    override suspend fun stats(): UserStats {
        val result = runCatching { api.getStats(userId()).toModel() }
        result.getOrNull()?.let {
            statsCacheStore.save(it)
            return it
        }
        return statsCacheStore.read() ?: throw result.exceptionOrNull() ?: error("Stats failed to load")
    }
}

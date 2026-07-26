package com.factswipe.data.remote

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Query

interface ApiService {
    @GET("api/cards/feed")
    suspend fun getCardFeed(
        @Query("userId") userId: String,
        @Query("limit") limit: Int = 30,
    ): CardsResponseDto

    @POST("api/judgments")
    suspend fun submitJudgment(@Body body: JudgmentRequestDto): JudgmentResponseDto

    @POST("api/feedback")
    suspend fun sendFeedback(@Body body: FeedbackRequestDto): FeedbackResponseDto

    @GET("api/leaderboard")
    suspend fun getLeaderboard(@Query("date") date: String? = null): LeaderboardResponseDto

    @GET("api/stats")
    suspend fun getStats(@Query("userId") userId: String): StatsResponseDto
}

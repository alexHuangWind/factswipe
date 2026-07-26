package com.factswipe.viewmodel

import com.factswipe.data.Category
import com.factswipe.data.UserStats
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class StatsViewModelTest {
    @get:Rule
    val mainDispatcherRule = MainDispatcherRule()

    @Test
    fun statsLoadAggregatesDisplayStateAndShareText() = runTest {
        val repository = FakeRepository().apply {
            stats = UserStats(
                todayAccuracy = 0.756,
                streak = 3,
                totalJudged = 42,
                weakestCategory = Category.Health,
            )
        }
        val viewModel = StatsViewModel(repository)
        advanceUntilIdle()

        val state = viewModel.uiState.value

        assertEquals(false, state.loading)
        assertEquals(Category.Health, state.stats?.weakestCategory)
        assertEquals("My FactSwipe accuracy today is 76%, with a 3-day streak and 42 judged cards.", state.shareText)
    }
}

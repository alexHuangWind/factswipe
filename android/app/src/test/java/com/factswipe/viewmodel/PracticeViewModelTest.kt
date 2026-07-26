package com.factswipe.viewmodel

import com.factswipe.data.Guess
import com.factswipe.data.JudgmentResult
import com.factswipe.data.Verdict
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.test.advanceUntilIdle
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Rule
import org.junit.Test

@OptIn(ExperimentalCoroutinesApi::class)
class PracticeViewModelTest {
    @get:Rule
    val mainDispatcherRule = MainDispatcherRule()

    @Test
    fun submitDecisionShowsFeedbackThenNextAdvancesCard() = runTest {
        val repository = FakeRepository().apply {
            cards = listOf(testCard(1), testCard(2))
            judgment = JudgmentResult(true, Verdict.Real, "Evidence", "Hook", "Tip", "Source", "https://e.test")
        }
        val viewModel = PracticeViewModel(repository) { 1_000L }
        advanceUntilIdle()

        viewModel.submitDecision(Guess.Real)
        advanceUntilIdle()

        assertEquals(0, viewModel.uiState.value.activeIndex)
        assertEquals(1, viewModel.uiState.value.attempted)
        assertEquals(1, viewModel.uiState.value.correct)
        assertNotNull(viewModel.uiState.value.feedback)

        viewModel.nextCard()

        assertEquals(1, viewModel.uiState.value.activeIndex)
        assertEquals(null, viewModel.uiState.value.feedback)
    }
}

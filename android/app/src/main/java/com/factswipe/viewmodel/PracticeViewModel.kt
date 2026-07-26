package com.factswipe.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.factswipe.data.Card
import com.factswipe.data.Guess
import com.factswipe.data.JudgmentResult
import com.factswipe.data.repository.FactSwipeRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class FeedbackState(val card: Card, val result: JudgmentResult)

data class PracticeUiState(
    val loading: Boolean = true,
    val loadingMore: Boolean = false,
    val submitting: Boolean = false,
    val cards: List<Card> = emptyList(),
    val activeIndex: Int = 0,
    val remaining: Int = 0,
    val attempted: Int = 0,
    val correct: Int = 0,
    val error: String? = null,
    val feedback: FeedbackState? = null,
) {
    val activeCard: Card? get() = cards.getOrNull(activeIndex)
    val progressTotal: Int get() = cards.size + remaining
    val progressCurrent: Int get() = minOf(activeIndex + 1, progressTotal)
    val completed: Boolean get() = !loading && !loadingMore && activeIndex >= cards.size && remaining == 0
}

class PracticeViewModel(
    private val repository: FactSwipeRepository,
    private val clock: () -> Long = { System.currentTimeMillis() },
) : ViewModel() {
    private val _uiState = MutableStateFlow(PracticeUiState())
    val uiState: StateFlow<PracticeUiState> = _uiState
    private var cardStartedAt = clock()

    init {
        loadCards()
    }

    fun loadCards() {
        loadFeed(reset = true)
    }

    fun refresh() {
        loadFeed(reset = true)
    }

    private fun loadFeed(reset: Boolean) {
        viewModelScope.launch {
            _uiState.update {
                if (reset) {
                    PracticeUiState(loading = true)
                } else {
                    it.copy(loadingMore = true, error = null)
                }
            }
            runCatching { repository.cardFeed() }
                .onSuccess { feed ->
                    cardStartedAt = clock()
                    _uiState.update {
                        val nextCards = if (reset) feed.cards else it.cards + feed.cards
                        it.copy(
                            loading = false,
                            loadingMore = false,
                            cards = nextCards,
                            activeIndex = if (reset) 0 else it.activeIndex,
                            remaining = feed.remaining,
                            error = null,
                        )
                    }
                }
                .onFailure { error ->
                    _uiState.update {
                        it.copy(
                            loading = false,
                            loadingMore = false,
                            error = error.message ?: "Cards failed to load",
                        )
                    }
                }
        }
    }

    fun submitDecision(guess: Guess) {
        val card = _uiState.value.activeCard ?: return
        if (_uiState.value.submitting || _uiState.value.feedback != null) return

        viewModelScope.launch {
            _uiState.update { it.copy(submitting = true, error = null) }
            val elapsed = (clock() - cardStartedAt).coerceAtLeast(0)
            runCatching { repository.submitJudgment(card.id, guess, elapsed) }
                .onSuccess { result -> handleResult(card, guess, result) }
                .onFailure { error ->
                    advanceWithError(error.message ?: "Submit failed")
                }
            _uiState.update { it.copy(submitting = false) }
        }
    }

    fun sendFeedback(valuable: Boolean) {
        val cardId = _uiState.value.feedback?.card?.id ?: return
        viewModelScope.launch {
            runCatching { repository.sendFeedback(cardId, valuable) }
        }
    }

    fun nextCard() {
        var shouldLoadMore = false
        _uiState.update {
            val nextIndex = it.activeIndex + 1
            shouldLoadMore = nextIndex >= it.cards.size && it.remaining > 0 && !it.loadingMore
            it.copy(activeIndex = nextIndex, feedback = null, error = null)
        }
        cardStartedAt = clock()
        if (shouldLoadMore) loadFeed(reset = false)
    }

    private fun handleResult(card: Card, guess: Guess, result: JudgmentResult) {
        if (guess == Guess.Skip) {
            nextCard()
            return
        }

        _uiState.update {
            it.copy(
                attempted = it.attempted + 1,
                correct = it.correct + if (result.correct == true) 1 else 0,
                feedback = FeedbackState(card, result),
            )
        }
    }

    private fun advanceWithError(message: String) {
        var shouldLoadMore = false
        _uiState.update {
            val nextIndex = it.activeIndex + 1
            shouldLoadMore = nextIndex >= it.cards.size && it.remaining > 0 && !it.loadingMore
            it.copy(activeIndex = nextIndex, feedback = null, error = message)
        }
        cardStartedAt = clock()
        if (shouldLoadMore) loadFeed(reset = false)
    }
}

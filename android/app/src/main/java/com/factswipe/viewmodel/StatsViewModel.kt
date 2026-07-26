package com.factswipe.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.factswipe.data.UserStats
import com.factswipe.data.repository.FactSwipeRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

data class StatsUiState(
    val loading: Boolean = true,
    val stats: UserStats? = null,
    val error: String? = null,
    val shareText: String = "",
)

class StatsViewModel(
    private val repository: FactSwipeRepository,
) : ViewModel() {
    private val _uiState = MutableStateFlow(StatsUiState())
    val uiState: StateFlow<StatsUiState> = _uiState

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            _uiState.update { it.copy(loading = true, error = null) }
            runCatching { repository.stats() }
                .onSuccess { stats ->
                    _uiState.update {
                        it.copy(loading = false, stats = stats, shareText = stats.shareText())
                    }
                }
                .onFailure { error ->
                    _uiState.update {
                        it.copy(loading = false, error = error.message ?: "Stats failed to load")
                    }
                }
        }
    }
}

fun UserStats.accuracyLabel(): String =
    todayAccuracy?.let { "${(it * 100).roundToInt()}%" } ?: "--"

private fun UserStats.shareText(): String =
    "My FactSwipe accuracy today is ${accuracyLabel()}, with a $streak-day streak and $totalJudged judged cards."

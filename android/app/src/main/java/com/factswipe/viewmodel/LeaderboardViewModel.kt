package com.factswipe.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.factswipe.data.LeaderboardEntry
import com.factswipe.data.repository.FactSwipeRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class LeaderboardUiState(
    val loading: Boolean = true,
    val entries: List<LeaderboardEntry> = emptyList(),
    val error: String? = null,
)

class LeaderboardViewModel(
    private val repository: FactSwipeRepository,
) : ViewModel() {
    private val _uiState = MutableStateFlow(LeaderboardUiState())
    val uiState: StateFlow<LeaderboardUiState> = _uiState

    init {
        refresh()
    }

    fun refresh() {
        viewModelScope.launch {
            _uiState.update { it.copy(loading = true, error = null) }
            runCatching { repository.leaderboard() }
                .onSuccess { entries ->
                    _uiState.update { it.copy(loading = false, entries = entries) }
                }
                .onFailure { error ->
                    _uiState.update {
                        it.copy(loading = false, error = error.message ?: "Leaderboard failed to load")
                    }
                }
        }
    }
}

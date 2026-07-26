package com.factswipe.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import com.factswipe.data.repository.FactSwipeRepository

class FactSwipeViewModelFactory(
    private val repository: FactSwipeRepository,
) : ViewModelProvider.Factory {
    @Suppress("UNCHECKED_CAST")
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        return when {
            modelClass.isAssignableFrom(PracticeViewModel::class.java) ->
                PracticeViewModel(repository) as T
            modelClass.isAssignableFrom(LeaderboardViewModel::class.java) ->
                LeaderboardViewModel(repository) as T
            modelClass.isAssignableFrom(StatsViewModel::class.java) ->
                StatsViewModel(repository) as T
            else -> error("Unknown ViewModel: ${modelClass.name}")
        }
    }
}


package com.factswipe.data.local

import android.content.Context
import androidx.datastore.preferences.core.doublePreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.factswipe.data.Category
import com.factswipe.data.UserStats
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.statsDataStore by preferencesDataStore("factswipe_stats")

class StatsCacheStore(private val context: Context) {
    private val accuracyKey = doublePreferencesKey("today_accuracy")
    private val streakKey = intPreferencesKey("streak")
    private val totalKey = intPreferencesKey("total_judged")
    private val weakestKey = stringPreferencesKey("weakest_category")

    suspend fun save(stats: UserStats) {
        context.statsDataStore.edit { preferences ->
            stats.todayAccuracy?.let { preferences[accuracyKey] = it }
                ?: preferences.remove(accuracyKey)
            preferences[streakKey] = stats.streak
            preferences[totalKey] = stats.totalJudged
            stats.weakestCategory?.let { preferences[weakestKey] = it.wireValue }
                ?: preferences.remove(weakestKey)
        }
    }

    suspend fun read(): UserStats? {
        return context.statsDataStore.data.map { preferences ->
            val streak = preferences[streakKey] ?: return@map null
            val total = preferences[totalKey] ?: return@map null
            val weakest = preferences[weakestKey]?.let { wire ->
                Category.entries.firstOrNull { it.wireValue == wire }
            }

            UserStats(
                todayAccuracy = preferences[accuracyKey],
                streak = streak,
                totalJudged = total,
                weakestCategory = weakest,
            )
        }.first()
    }
}


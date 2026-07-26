package com.factswipe.data.local

import android.content.Context
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import java.util.UUID
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.userDataStore by preferencesDataStore("factswipe_user")

class UserStore(private val context: Context) {
    private val userIdKey = stringPreferencesKey("anonymous_user_id")

    suspend fun getUserId(): String {
        val existing = context.userDataStore.data
            .map { preferences -> preferences[userIdKey] }
            .first()

        if (!existing.isNullOrBlank()) {
            return existing
        }

        val created = UUID.randomUUID().toString()
        context.userDataStore.edit { preferences ->
            preferences[userIdKey] = created
        }
        return created
    }
}


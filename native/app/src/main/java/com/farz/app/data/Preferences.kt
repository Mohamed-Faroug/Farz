package com.farz.app.data

import android.content.Context
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.flow.map
import javax.inject.Inject

private val Context.settings by preferencesDataStore("settings")
data class Options(val arabic: Boolean = true, val theme: String = "dark",
                   val album: String? = null, val welcomed: Boolean = false, val asked: Boolean = false)

class Preferences @Inject constructor(@ApplicationContext context: Context) {
    private val store = context.settings
    val options = store.data.map {
        Options(it[stringPreferencesKey("language")] != "en", it[stringPreferencesKey("theme")] ?: "dark",
            it[stringPreferencesKey("album")], it[booleanPreferencesKey("welcome")] == true,
            it[booleanPreferencesKey("asked")] == true)
    }
    suspend fun save(name: String, value: String?) {
        store.edit {
            if (value == null) it.remove(stringPreferencesKey(name))
            else it[stringPreferencesKey(name)] = value
        }
    }
    suspend fun mark(name: String) { store.edit { it[booleanPreferencesKey(name)] = true } }
}

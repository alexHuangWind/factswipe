package com.factswipe.di

import android.content.Context
import com.factswipe.BuildConfig
import com.factswipe.data.local.StatsCacheStore
import com.factswipe.data.local.UserStore
import com.factswipe.data.remote.ApiService
import com.factswipe.data.repository.DefaultFactSwipeRepository
import com.factswipe.data.repository.FactSwipeRepository
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory

class AppContainer(context: Context) {
    private val logging = HttpLoggingInterceptor().apply {
        level = HttpLoggingInterceptor.Level.BASIC
    }

    private val client = OkHttpClient.Builder()
        .addInterceptor(logging)
        .build()

    private val retrofit = Retrofit.Builder()
        .baseUrl(BuildConfig.API_BASE_URL)
        .client(client)
        .addConverterFactory(GsonConverterFactory.create())
        .build()

    private val api: ApiService = retrofit.create(ApiService::class.java)
    private val userStore = UserStore(context.applicationContext)
    private val statsCacheStore = StatsCacheStore(context.applicationContext)

    val repository: FactSwipeRepository =
        DefaultFactSwipeRepository(api, userStore, statsCacheStore)
}


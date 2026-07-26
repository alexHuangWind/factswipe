package com.factswipe

import android.app.Application
import com.factswipe.di.AppContainer

class FactSwipeApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}


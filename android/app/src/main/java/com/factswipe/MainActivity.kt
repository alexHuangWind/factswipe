package com.factswipe

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.factswipe.ui.FactSwipeApp as FactSwipeNavApp
import com.factswipe.ui.theme.FactSwipeTheme
import com.factswipe.viewmodel.FactSwipeViewModelFactory

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val repository = (application as FactSwipeApp).container.repository
        val factory = FactSwipeViewModelFactory(repository)

        setContent {
            FactSwipeTheme {
                FactSwipeNavApp(factory)
            }
        }
    }
}

package com.factswipe.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val AppBackground = Color(0xFF07080D)
val Panel = Color(0xFF11131B)
val PanelSoft = Color(0xFF181B25)
val Cyan = Color(0xFF67E8F9)
val Success = Color(0xFF6EE7B7)
val Danger = Color(0xFFFDA4AF)

private val colors = darkColorScheme(
    background = AppBackground,
    surface = Panel,
    surfaceVariant = PanelSoft,
    primary = Cyan,
    onPrimary = Color(0xFF061014),
    onBackground = Color.White,
    onSurface = Color.White,
)

@Composable
fun FactSwipeTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = colors, content = content)
}


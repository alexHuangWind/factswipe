package com.factswipe.ui

import android.content.Intent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.factswipe.ui.components.CenteredState
import com.factswipe.ui.components.InfoTile
import com.factswipe.viewmodel.StatsUiState
import com.factswipe.viewmodel.accuracyLabel

@Composable
fun StatsScreen(state: StatsUiState) {
    val context = LocalContext.current
    Column(Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 18.dp)) {
        Text("Me", color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.Black)
        Text("Anonymous progress is saved on this device", color = Color(0xFF71717A), fontSize = 12.sp)
        when {
            state.loading -> CenteredState("Loading stats", "Syncing your practice history", Modifier.weight(1f))
            state.error != null -> CenteredState("Load failed", state.error, Modifier.weight(1f))
            state.stats != null -> StatsContent(state) { text ->
                val intent = Intent(Intent.ACTION_SEND).apply {
                    type = "text/plain"
                    putExtra(Intent.EXTRA_TEXT, text)
                }
                context.startActivity(Intent.createChooser(intent, "Share scorecard"))
            }
        }
    }
}

@Composable
private fun StatsContent(state: StatsUiState, onShare: (String) -> Unit) {
    val stats = state.stats ?: return
    StatCard {
        Text("Today's accuracy", color = Color(0xFFA5F3FC), fontSize = 13.sp, fontWeight = FontWeight.Black)
        Text(stats.accuracyLabel(), color = Color.White, fontSize = 62.sp, fontWeight = FontWeight.Black)
        Text(
            if (stats.todayAccuracy == null) "No judged cards yet today" else "Keep checking both headlines and sources",
            color = Color(0xFFA1A1AA),
            fontSize = 14.sp,
        )
        Row(Modifier.padding(top = 18.dp)) {
            InfoTile("Streak", "${stats.streak} days", Modifier.weight(1f))
            InfoTile("Judged", "${stats.totalJudged}", Modifier.padding(start = 10.dp).weight(1f))
        }
    }
    StatCard {
        Text("Weakest category", color = Color(0xFF71717A), fontSize = 12.sp, fontWeight = FontWeight.Black)
        Text(
            stats.weakestCategory?.label ?: "No weak category yet",
            modifier = Modifier.padding(top = 10.dp),
            color = Color.White,
            fontSize = 26.sp,
            fontWeight = FontWeight.Black,
        )
        Text(
            stats.weakestCategory?.tip ?: "After a few judged cards, tailored practice tips will appear here.",
            modifier = Modifier.padding(top = 8.dp),
            color = Color(0xFFA1A1AA),
            lineHeight = 22.sp,
        )
    }
    Button(
        onClick = { onShare(state.shareText) },
        modifier = Modifier.fillMaxWidth().padding(top = 18.dp),
        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF164E63)),
        shape = RoundedCornerShape(16.dp),
    ) {
        Text("Share scorecard", fontWeight = FontWeight.Black)
    }
}

@Composable
private fun StatCard(content: @Composable () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth().padding(top = 16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White.copy(alpha = 0.045f)),
        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.1f)),
        shape = RoundedCornerShape(24.dp),
    ) {
        Column(Modifier.padding(18.dp)) { content() }
    }
}

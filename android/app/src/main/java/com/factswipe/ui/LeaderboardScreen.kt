package com.factswipe.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.factswipe.data.LeaderboardEntry
import com.factswipe.ui.components.CenteredState
import com.factswipe.ui.components.InfoTile
import com.factswipe.viewmodel.LeaderboardUiState

@Composable
fun LeaderboardScreen(state: LeaderboardUiState) {
    Column(Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 18.dp)) {
        Text("Today's most fooled", color = Color.White, fontSize = 25.sp, fontWeight = FontWeight.Black)
        Text("Top 10", color = Color(0xFF71717A), fontSize = 12.sp)
        when {
            state.loading -> CenteredState("Building leaderboard", "Syncing today's practice data", Modifier.weight(1f))
            state.error != null -> CenteredState("Load failed", state.error, Modifier.weight(1f))
            state.entries.isEmpty() -> CenteredState("No leaderboard yet", "Check back after more people practice", Modifier.weight(1f))
            else -> LazyColumn(Modifier.padding(top = 16.dp)) {
                itemsIndexed(state.entries) { index, entry ->
                    LeaderboardCard(rank = index + 1, entry = entry)
                }
            }
        }
    }
}

@Composable
private fun LeaderboardCard(rank: Int, entry: LeaderboardEntry) {
    val score = (entry.score * 100).toInt().coerceIn(0, 100)
    Card(
        modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White.copy(alpha = 0.045f)),
        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.1f)),
        shape = RoundedCornerShape(24.dp),
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.Top) {
                Text(rankLabel(rank), color = Color.White, fontSize = 22.sp, fontWeight = FontWeight.Black)
                Column(Modifier.padding(start = 12.dp).weight(1f)) {
                    Row {
                        Text(entry.card.category.label, color = Color(0xFFD4D4D8), fontSize = 12.sp, fontWeight = FontWeight.Black)
                        if (rank == 1) {
                            Text(" Most fooled today", color = Color(0xFFFDE68A), fontSize = 12.sp, fontWeight = FontWeight.Black)
                        }
                    }
                    Text(
                        entry.card.title,
                        modifier = Modifier.padding(top = 6.dp),
                        color = Color.White,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Black,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            Row(Modifier.padding(top = 14.dp)) {
                InfoTile("Fooled rate", "${percent(entry.errorRate)} fooled", Modifier.weight(1f))
                Spacer(Modifier.padding(horizontal = 5.dp))
                InfoTile("Attempts", "${entry.attempts}", Modifier.weight(1f))
            }
            Row(Modifier.padding(top = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                Text("Practice value", color = Color(0xFFA1A1AA), fontSize = 12.sp, fontWeight = FontWeight.Bold)
                Spacer(Modifier.weight(1f))
                Text("$score", color = Color(0xFFA5F3FC), fontWeight = FontWeight.Black)
            }
            LinearProgressIndicator(
                progress = { score / 100f },
                modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                color = Color(0xFF67E8F9),
                trackColor = Color.White.copy(alpha = 0.1f),
            )
        }
    }
}

private fun rankLabel(rank: Int): String = when (rank) {
    1 -> "1"
    2 -> "2"
    3 -> "3"
    else -> rank.toString()
}

private fun percent(value: Double): String = "${(value * 100).toInt()}%"

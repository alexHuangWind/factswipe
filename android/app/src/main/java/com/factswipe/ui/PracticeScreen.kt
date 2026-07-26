package com.factswipe.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.factswipe.data.Guess
import com.factswipe.ui.components.CenteredState
import com.factswipe.ui.components.FeedbackSheet
import com.factswipe.ui.components.SwipeDeck
import com.factswipe.viewmodel.PracticeUiState

@Composable
fun PracticeScreen(
    state: PracticeUiState,
    onDecision: (Guess) -> Unit,
    onFeedback: (Boolean) -> Unit,
    onNext: () -> Unit,
    onRefresh: () -> Unit,
    onOpenLeaderboard: () -> Unit,
) {
    Column(Modifier.fillMaxSize().padding(horizontal = 16.dp, vertical = 18.dp)) {
        Header(state)
        when {
            state.loading -> CenteredState("Shuffling", "Loading practice cards", Modifier.weight(1f))
            state.error != null && state.cards.isEmpty() ->
                CenteredState("Load failed", state.error, Modifier.weight(1f))
            state.completed -> CompletionView(onRefresh)
            state.cards.isEmpty() -> CompletionView(onRefresh)
            else -> TrainingArea(state, onDecision)
        }
    }

    state.feedback?.let {
        FeedbackSheet(state = it, onFeedback = onFeedback, onNext = onNext)
    }
}

@Composable
private fun Header(state: PracticeUiState) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Column {
            Text("FactSwipe", color = Color.White, fontSize = 26.sp, fontWeight = FontWeight.Black)
            Text("3 minutes a day. Learn to spot fake news.", color = Color(0xFF71717A), fontSize = 12.sp)
        }
        Spacer(Modifier.weight(1f))
        val progress = when {
            state.loading || state.progressTotal == 0 -> "0/0"
            state.completed -> "${state.cards.size}/${state.cards.size}"
            else -> "${state.progressCurrent}/${state.progressTotal}"
        }
        Text(progress, color = Color.White, fontWeight = FontWeight.Black)
    }
}

@Composable
private fun TrainingArea(state: PracticeUiState, onDecision: (Guess) -> Unit) {
    Column(Modifier.fillMaxSize()) {
        SwipeDeck(
            cards = state.cards,
            activeIndex = state.activeIndex,
            disabled = state.submitting || state.feedback != null,
            onDecision = onDecision,
            modifier = Modifier.fillMaxWidth().weight(1f).padding(top = 18.dp),
        )
        state.error?.let {
            Text(it, modifier = Modifier.padding(top = 8.dp), color = Color(0xFFFDA4AF))
        }
        Row(
            Modifier.fillMaxWidth().padding(top = 16.dp, bottom = 6.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            ActionButton("FAKE", Color(0xFFBE123C), state.submitting, Modifier.weight(1f)) {
                onDecision(Guess.Fake)
            }
            ActionButton("SKIP", Color(0xFF52525B), state.submitting, Modifier.width(92.dp)) {
                onDecision(Guess.Skip)
            }
            ActionButton("REAL", Color(0xFF059669), state.submitting, Modifier.weight(1f)) {
                onDecision(Guess.Real)
            }
        }
    }
}

@Composable
private fun ActionButton(text: String, color: Color, disabled: Boolean, modifier: Modifier, onClick: () -> Unit) {
    OutlinedButton(
        onClick = onClick,
        enabled = !disabled,
        modifier = modifier.height(56.dp),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
        border = BorderStroke(1.dp, color.copy(alpha = 0.55f)),
        shape = RoundedCornerShape(16.dp),
    ) {
        Text(text, fontSize = 16.sp, fontWeight = FontWeight.Black)
    }
}

@Composable
private fun CompletionView(onRefresh: () -> Unit) {
    Column(Modifier.fillMaxSize(), verticalArrangement = Arrangement.Center) {
        Text("You're all caught up 🎉", color = Color(0xFFA5F3FC), fontWeight = FontWeight.Black)
        Text(
            "You've judged every card. Fresh real & fake stories drop tomorrow — come back to keep your eye sharp.",
            modifier = Modifier.padding(top = 12.dp),
            color = Color(0xFFD4D4D8),
            fontSize = 17.sp,
            lineHeight = 24.sp,
        )
        Button(
            onClick = onRefresh,
            modifier = Modifier.fillMaxWidth().padding(top = 28.dp),
            colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF164E63)),
            shape = RoundedCornerShape(16.dp),
        ) {
            Text("Refresh", fontWeight = FontWeight.Black)
        }
    }
}

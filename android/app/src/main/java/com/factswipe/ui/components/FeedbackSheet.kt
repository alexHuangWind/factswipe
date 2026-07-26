package com.factswipe.ui.components

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalUriHandler
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.factswipe.ui.theme.Danger
import com.factswipe.ui.theme.Success
import com.factswipe.viewmodel.FeedbackState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FeedbackSheet(
    state: FeedbackState,
    onFeedback: (Boolean) -> Unit,
    onNext: () -> Unit,
) {
    val uriHandler = LocalUriHandler.current
    var selected by remember(state.card.id) { mutableStateOf<Boolean?>(null) }
    val result = state.result
    val title = when {
        result.correct == true && result.verdict.name == "Real" -> "Correct — this one's real."
        result.correct == true -> "You spotted it."
        else -> "This one fooled you."
    }

    ModalBottomSheet(
        containerColor = Color(0xFF09090B),
        contentColor = Color.White,
        onDismissRequest = onNext,
    ) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 10.dp)) {
            Text(
                title,
                color = if (result.correct == true) Success else Danger,
                fontSize = 26.sp,
                fontWeight = FontWeight.Black,
            )
            Pill("Correct answer: ${result.verdict.label}", Modifier.padding(top = 8.dp))
            InfoBlock("Why it fools people", result.misleadingPoints)
            InfoBlock("How to spot it", result.tip)
            InfoBlock("Evidence", result.evidence)
            SourceBlock(result.sourceName) { uriHandler.openUri(result.sourceUrl) }

            CardBlock {
                Text("Was this worth practicing?", fontSize = 14.sp, fontWeight = FontWeight.Bold)
                Row(Modifier.padding(top = 10.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    VoteButton("👍", selected == true, Modifier.weight(1f)) {
                        selected = true
                        onFeedback(true)
                    }
                    VoteButton("👎", selected == false, Modifier.weight(1f)) {
                        selected = false
                        onFeedback(false)
                    }
                }
            }
            Button(
                onClick = onNext,
                modifier = Modifier.fillMaxWidth().padding(top = 12.dp, bottom = 18.dp),
                colors = ButtonDefaults.buttonColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
            ) {
                Text("Next", color = Color(0xFF09090B), fontWeight = FontWeight.Black)
            }
        }
    }
}

@Composable
private fun InfoBlock(title: String, content: String) {
    CardBlock {
        Text(title, color = Color(0xFFA1A1AA), fontSize = 12.sp, fontWeight = FontWeight.Black)
        Text(content, modifier = Modifier.padding(top = 6.dp), color = Color.White, lineHeight = 21.sp)
    }
}

@Composable
private fun SourceBlock(sourceName: String, onClick: () -> Unit) {
    CardBlock {
        Text("Source", color = Color(0xFFA1A1AA), fontSize = 12.sp, fontWeight = FontWeight.Black)
        OutlinedButton(onClick = onClick, modifier = Modifier.padding(top = 4.dp)) {
            Text(sourceName, color = Color(0xFF67E8F9), fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
private fun CardBlock(content: @Composable () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth().padding(top = 10.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White.copy(alpha = 0.045f)),
        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.1f)),
        shape = RoundedCornerShape(16.dp),
    ) {
        Column(Modifier.padding(14.dp)) { content() }
    }
}

@Composable
private fun Pill(text: String, modifier: Modifier = Modifier) {
    Text(
        text,
        modifier = modifier,
        color = Color.White,
        fontSize = 14.sp,
        fontWeight = FontWeight.Bold,
    )
}

@Composable
private fun VoteButton(label: String, active: Boolean, modifier: Modifier, onClick: () -> Unit) {
    OutlinedButton(
        onClick = onClick,
        modifier = modifier,
        border = BorderStroke(1.dp, if (active) Color(0xFF67E8F9) else Color.White.copy(alpha = 0.1f)),
        shape = RoundedCornerShape(16.dp),
    ) {
        Text(label, fontSize = 24.sp)
    }
}

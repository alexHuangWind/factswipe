package com.factswipe.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.VectorConverter
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import coil.compose.AsyncImage
import com.factswipe.BuildConfig
import com.factswipe.data.Card
import com.factswipe.data.Category
import com.factswipe.data.Guess
import kotlin.math.absoluteValue
import kotlin.math.roundToInt
import kotlinx.coroutines.launch

@Composable
fun SwipeDeck(
    cards: List<Card>,
    activeIndex: Int,
    disabled: Boolean,
    onDecision: (Guess) -> Unit,
    modifier: Modifier = Modifier,
) {
    Box(modifier) {
        cards.slice(activeIndex until minOf(activeIndex + 3, cards.size))
            .mapIndexed { index, card -> index to card }
            .asReversed()
            .forEach { (index, card) ->
                SwipeCard(
                    card = card,
                    stackOffset = index,
                    enabled = index == 0 && !disabled,
                    onDecision = onDecision,
                )
            }
    }
}

@Composable
private fun SwipeCard(card: Card, stackOffset: Int, enabled: Boolean, onDecision: (Guess) -> Unit) {
    val offset = remember(card.id) { Animatable(Offset.Zero, Offset.VectorConverter) }
    val scope = rememberCoroutineScope()
    val alphaFake = ((-offset.value.x - 48f) / 112f).coerceIn(0f, 1f)
    val alphaReal = ((offset.value.x - 48f) / 112f).coerceIn(0f, 1f)
    val alphaSkip = ((-offset.value.y - 48f) / 112f).coerceIn(0f, 1f)

    Card(
        modifier = Modifier
            .fillMaxSize()
            .offset {
                val y = if (enabled) offset.value.y else stackOffset * 18f
                IntOffset(offset.value.x.roundToInt(), y.roundToInt())
            }
            .graphicsLayer {
                rotationZ = if (enabled) offset.value.x / 18f else 0f
                scaleX = 1f - stackOffset * 0.055f
                scaleY = 1f - stackOffset * 0.055f
            }
            .pointerInput(enabled, card.id) {
                if (!enabled) return@pointerInput
                detectDragGestures(
                    onDragCancel = { scope.launch { offset.snapBack() } },
                    onDragEnd = { scope.launch { offset.finishDrag(onDecision) } },
                ) { change, dragAmount ->
                    change.consume()
                    scope.launch { offset.snapTo(offset.value + dragAmount) }
                }
            },
        shape = RoundedCornerShape(28.dp),
        colors = CardDefaults.cardColors(containerColor = Color(0xFF18181B)),
        border = BorderStroke(1.dp, Color.White.copy(alpha = 0.1f)),
    ) {
        Box(Modifier.fillMaxSize()) {
            Column(Modifier.fillMaxSize()) {
                CardImage(card, Modifier.weight(0.42f))
                CardText(card, Modifier.weight(0.58f))
            }
            Sticker("FAKE", Color(0xFFE11D48), alphaFake, Modifier.align(Alignment.TopEnd))
            Sticker("REAL", Color(0xFF10B981), alphaReal, Modifier.align(Alignment.TopStart))
            Sticker("SKIP", Color(0xFF52525B), alphaSkip, Modifier.align(Alignment.TopCenter))
        }
    }
}

@Composable
private fun CardImage(card: Card, modifier: Modifier) {
    Box(
        modifier = modifier
            .fillMaxWidth()
            .background(categoryBrush(card.category)),
        contentAlignment = Alignment.Center,
    ) {
        Text(card.category.label, color = Color.White.copy(alpha = 0.72f), fontWeight = FontWeight.Black)
        card.imageUrl?.let {
            AsyncImage(
                model = absoluteUrl(it),
                contentDescription = null,
                modifier = Modifier.fillMaxSize(),
                contentScale = ContentScale.Crop,
            )
        }
    }
}

@Composable
private fun CardText(card: Card, modifier: Modifier) {
    Column(modifier.padding(22.dp).verticalScroll(rememberScrollState())) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                card.category.label,
                modifier = Modifier
                    .clip(RoundedCornerShape(50))
                    .background(Color.White.copy(alpha = 0.1f))
                    .padding(horizontal = 12.dp, vertical = 6.dp),
                color = Color(0xFFA5F3FC),
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
            )
            Spacer(Modifier.weight(1f))
            Text("★".repeat(card.difficulty), color = Color(0xFFFCD34D), fontSize = 13.sp)
        }
        Text(card.title, modifier = Modifier.padding(top = 18.dp), color = Color.White, fontSize = 23.sp, fontWeight = FontWeight.Black, lineHeight = 28.sp)
        Text(card.summary, modifier = Modifier.padding(top = 14.dp), color = Color(0xFFD4D4D8), fontSize = 16.sp, lineHeight = 24.sp)
        Spacer(Modifier.height(12.dp))
        card.imageCredit?.let { Text(it, color = Color(0xFF71717A), fontSize = 12.sp, lineHeight = 18.sp) }
    }
}

@Composable
private fun Sticker(text: String, color: Color, alpha: Float, modifier: Modifier) {
    Text(
        text,
        modifier = modifier.padding(20.dp).graphicsLayer { this.alpha = alpha }.background(color, RoundedCornerShape(16.dp)).padding(horizontal = 16.dp, vertical = 8.dp),
        color = Color.White,
        fontSize = 24.sp,
        fontWeight = FontWeight.Black,
    )
}

private suspend fun Animatable<Offset, *>.finishDrag(onDecision: (Guess) -> Unit) {
    val guess = when {
        value.y < -110f && value.y.absoluteValue > value.x.absoluteValue * 0.75f -> Guess.Skip
        value.x > 110f -> Guess.Real
        value.x < -110f -> Guess.Fake
        else -> null
    }
    if (guess == null) snapBack() else {
        val target = when (guess) {
            Guess.Real -> Offset(540f, 24f)
            Guess.Fake -> Offset(-540f, 24f)
            Guess.Skip -> Offset(0f, -640f)
        }
        animateTo(target, tween(260))
        onDecision(guess)
    }
}

private suspend fun Animatable<Offset, *>.snapBack() {
    animateTo(Offset.Zero, spring(stiffness = 460f, dampingRatio = 0.78f))
}

private fun absoluteUrl(path: String): String {
    if (path.startsWith("http")) return path
    val suffix = if (path.startsWith("/")) path else "/$path"
    return BuildConfig.API_BASE_URL.trimEnd('/') + suffix
}

private fun categoryBrush(category: Category): Brush = when (category) {
    Category.Politics -> Brush.linearGradient(listOf(Color(0xFF3B2F63), Color(0xFFB2455D)))
    Category.Tech -> Brush.linearGradient(listOf(Color(0xFF0F766E), Color(0xFF2563EB)))
    Category.Entertainment -> Brush.linearGradient(listOf(Color(0xFFBE185D), Color(0xFFF97316)))
    Category.Finance -> Brush.linearGradient(listOf(Color(0xFF14532D), Color(0xFFCA8A04)))
    Category.Health -> Brush.linearGradient(listOf(Color(0xFF15803D), Color(0xFF06B6D4)))
    Category.History -> Brush.linearGradient(listOf(Color(0xFF713F12), Color(0xFF7C2D12)))
    Category.AiImage -> Brush.linearGradient(listOf(Color(0xFF6D28D9), Color(0xFF0891B2)))
    Category.Society -> Brush.linearGradient(listOf(Color(0xFF334155), Color(0xFFDC2626)))
    Category.Science -> Brush.linearGradient(listOf(Color(0xFF1D4ED8), Color(0xFF7C3AED)))
}

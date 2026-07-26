package com.factswipe.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.EmojiEvents
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material.icons.filled.Person
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.factswipe.data.Guess
import com.factswipe.ui.theme.AppBackground
import com.factswipe.viewmodel.FactSwipeViewModelFactory
import com.factswipe.viewmodel.LeaderboardViewModel
import com.factswipe.viewmodel.PracticeViewModel
import com.factswipe.viewmodel.StatsViewModel

private enum class Tab(val route: String, val label: String) {
    Practice("practice", "Practice"),
    Leaderboard("leaderboard", "Leaderboard"),
    Stats("stats", "Me"),
}

@Composable
fun FactSwipeApp(factory: FactSwipeViewModelFactory) {
    val navController = rememberNavController()
    val backStack by navController.currentBackStackEntryAsState()
    val route = backStack?.destination?.route ?: Tab.Practice.route

    Scaffold(
        containerColor = AppBackground,
        topBar = {
            TopMenu(route) { target ->
                navController.navigateTab(target)
            }
        },
    ) { padding ->
        NavHost(
            navController = navController,
            startDestination = Tab.Practice.route,
            modifier = Modifier.padding(padding),
        ) {
            composable(Tab.Practice.route) {
                val vm: PracticeViewModel = viewModel(factory = factory)
                val state by vm.uiState.collectAsStateWithLifecycle()
                PracticeScreen(
                    state = state,
                    onDecision = { guess: Guess -> vm.submitDecision(guess) },
                    onFeedback = vm::sendFeedback,
                    onNext = vm::nextCard,
                    onRefresh = vm::refresh,
                    onOpenLeaderboard = { navController.navigate(Tab.Leaderboard.route) },
                )
            }
            composable(Tab.Leaderboard.route) {
                val vm: LeaderboardViewModel = viewModel(factory = factory)
                val state by vm.uiState.collectAsStateWithLifecycle()
                LeaderboardScreen(state)
            }
            composable(Tab.Stats.route) {
                val vm: StatsViewModel = viewModel(factory = factory)
                val state by vm.uiState.collectAsStateWithLifecycle()
                StatsScreen(state)
            }
        }
    }
}

@Composable
private fun TopMenu(currentRoute: String, onSelect: (Tab) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    Row(
        modifier = Modifier.fillMaxWidth().height(48.dp).padding(horizontal = 8.dp),
        horizontalArrangement = Arrangement.End,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconButton(onClick = { expanded = true }) {
            Icon(Icons.Default.Menu, contentDescription = "Menu", tint = Color.White)
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            Tab.entries.forEach { tab ->
                DropdownMenuItem(
                    text = { Text(tab.label) },
                    onClick = {
                        expanded = false
                        if (currentRoute != tab.route) onSelect(tab)
                    },
                    leadingIcon = {
                    Icon(
                        imageVector = when (tab) {
                            Tab.Practice -> Icons.Default.Home
                            Tab.Leaderboard -> Icons.Default.EmojiEvents
                            Tab.Stats -> Icons.Default.Person
                        },
                        contentDescription = tab.label,
                    )
                    },
                )
            }
        }
    }
}

private fun androidx.navigation.NavHostController.navigateTab(target: Tab) {
    navigate(target.route) {
        popUpTo(graph.findStartDestination().id) {
            saveState = true
        }
        launchSingleTop = true
        restoreState = true
    }
}

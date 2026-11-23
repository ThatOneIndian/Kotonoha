package com.kotonoha.app.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Style
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import com.kotonoha.app.data.KotonohaViewModel
import com.kotonoha.app.ui.screens.BrowseScreen
import com.kotonoha.app.ui.screens.DecksScreen
import com.kotonoha.app.ui.screens.HomeScreen
import com.kotonoha.app.ui.screens.SettingsScreen
import com.kotonoha.app.ui.screens.StudySessionScreen
import com.kotonoha.app.ui.theme.HoshizoraColors
import com.kotonoha.app.ui.theme.StarfieldBackdrop

private enum class MainTab(val label: String, val icon: ImageVector) {
    HOME("Home", Icons.Default.Home),
    DECKS("Decks", Icons.Default.Style),
    CARDS("Cards", Icons.Default.Search),
    SETTINGS("Settings", Icons.Default.Settings),
}

@Composable
fun KotonohaAppShell(vm: KotonohaViewModel = viewModel()) {
    val state by vm.uiState.collectAsState()
    var activeTab by rememberSaveable { mutableStateOf(MainTab.HOME) }
    var studyDeckId by rememberSaveable { mutableStateOf<String?>(null) }

    Box(modifier = Modifier.fillMaxSize()) {
        StarfieldBackdrop()

        if (studyDeckId != null) {
            StudySessionScreen(
                state = state,
                deckId = studyDeckId!!,
                onRate = vm::rateCard,
                onClose = { studyDeckId = null },
            )
        } else {
            Scaffold(
                containerColor = Color.Transparent,
                bottomBar = {
                    NavigationBar(containerColor = HoshizoraColors.CelestialCanvas) {
                        MainTab.entries.forEach { tab ->
                            NavigationBarItem(
                                selected = activeTab == tab,
                                onClick = { activeTab = tab },
                                icon = {
                                    if (tab == MainTab.DECKS && state.totalDueCount > 0) {
                                        BadgedBox(
                                            badge = {
                                                Badge(containerColor = HoshizoraColors.RatingAgain) {
                                                    Text(
                                                        if (state.totalDueCount > 99) "99+" else "${state.totalDueCount}"
                                                    )
                                                }
                                            }
                                        ) {
                                            Icon(tab.icon, contentDescription = tab.label)
                                        }
                                    } else {
                                        Icon(tab.icon, contentDescription = tab.label)
                                    }
                                },
                                label = { Text(tab.label) },
                                colors = NavigationBarItemDefaults.colors(
                                    selectedIconColor = HoshizoraColors.Periwinkle,
                                    selectedTextColor = HoshizoraColors.Periwinkle,
                                    unselectedIconColor = HoshizoraColors.TextMuted,
                                    unselectedTextColor = HoshizoraColors.TextMuted,
                                    indicatorColor = HoshizoraColors.ElevatedSurface,
                                ),
                            )
                        }
                    }
                },
            ) { innerPadding ->
                Box(modifier = Modifier.padding(innerPadding)) {
                    when (activeTab) {
                        MainTab.HOME -> HomeScreen(
                            state = state,
                            onStartStudy = { studyDeckId = it },
                        )
                        MainTab.DECKS -> DecksScreen(
                            state = state,
                            onStartStudy = { studyDeckId = it },
                        )
                        MainTab.CARDS -> BrowseScreen(state = state)
                        MainTab.SETTINGS -> SettingsScreen(
                            state = state,
                            onUpdateSettings = vm::updateSettings,
                            onReset = vm::resetToSeedData,
                        )
                    }
                }
            }
        }
    }
}

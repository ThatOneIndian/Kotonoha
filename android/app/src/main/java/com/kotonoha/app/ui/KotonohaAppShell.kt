package com.kotonoha.app.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FileDownload
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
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
import com.kotonoha.app.ui.screens.AnkiImportScreen
import com.kotonoha.app.ui.screens.BrowseScreen
import com.kotonoha.app.ui.screens.HomeScreen
import com.kotonoha.app.ui.screens.LessonSessionScreen
import com.kotonoha.app.ui.screens.LevelsScreen
import com.kotonoha.app.ui.screens.ReviewSessionScreen
import com.kotonoha.app.ui.screens.SettingsScreen
import com.kotonoha.app.ui.theme.HoshizoraColors
import com.kotonoha.app.ui.theme.StarfieldBackdrop

private enum class MainTab(val label: String, val icon: ImageVector) {
    DASHBOARD("Home", Icons.Default.Home),
    LEVELS("Levels", Icons.Default.Layers),
    VOCAB("Vocab", Icons.Default.Search),
    ANKI("Anki", Icons.Default.FileDownload),
    SETTINGS("Settings", Icons.Default.Settings),
}

private enum class ActiveSession { NONE, LESSONS, REVIEWS }

@Composable
fun KotonohaAppShell(vm: KotonohaViewModel = viewModel()) {
    val state by vm.uiState.collectAsState()
    var activeTab by rememberSaveable { mutableStateOf(MainTab.DASHBOARD) }
    var session by rememberSaveable { mutableStateOf(ActiveSession.NONE) }

    Box(modifier = Modifier.fillMaxSize()) {
        StarfieldBackdrop()

        when (session) {
            ActiveSession.LESSONS -> LessonSessionScreen(
                state = state,
                onCompleteBatch = { ids ->
                    vm.completeLessonBatch(ids)
                    session = ActiveSession.NONE
                },
                onClose = { session = ActiveSession.NONE },
            )
            ActiveSession.REVIEWS -> ReviewSessionScreen(
                state = state,
                onSubmitReview = vm::submitItemReview,
                onClose = { session = ActiveSession.NONE },
            )
            ActiveSession.NONE -> Scaffold(
                containerColor = Color.Transparent,
                bottomBar = {
                    NavigationBar(containerColor = HoshizoraColors.CelestialCanvas) {
                        MainTab.entries.forEach { tab ->
                            NavigationBarItem(
                                selected = activeTab == tab,
                                onClick = { activeTab = tab },
                                icon = {
                                    if (tab == MainTab.DASHBOARD && state.dueReviews.isNotEmpty()) {
                                        BadgedBox(
                                            badge = {
                                                Badge(containerColor = HoshizoraColors.TierApprentice) {
                                                    Text("${state.dueReviews.size}")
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
                        MainTab.DASHBOARD -> HomeScreen(
                            state = state,
                            onStartLessons = { session = ActiveSession.LESSONS },
                            onStartReviews = { session = ActiveSession.REVIEWS },
                            onOpenAnki = { activeTab = MainTab.ANKI },
                        )
                        MainTab.LEVELS -> LevelsScreen(state = state)
                        MainTab.VOCAB -> BrowseScreen(state = state)
                        MainTab.ANKI -> AnkiImportScreen(
                            onImport = { notes, name, mode ->
                                vm.importAnkiNotes(notes, name, mode)
                                activeTab = MainTab.LEVELS
                            }
                        )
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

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
import com.kotonoha.app.ui.screens.BrowseScreen
import com.kotonoha.app.ui.screens.GroupsScreen
import com.kotonoha.app.ui.screens.HomeScreen
import com.kotonoha.app.ui.screens.ImportScreen
import com.kotonoha.app.ui.screens.LessonSessionScreen
import com.kotonoha.app.ui.screens.ReviewSessionScreen
import com.kotonoha.app.ui.screens.SettingsScreen
import com.kotonoha.app.ui.theme.HoshizoraColors
import com.kotonoha.app.ui.theme.StarfieldBackdrop

private enum class MainTab(val label: String, val icon: ImageVector) {
    DASHBOARD("Home", Icons.Default.Home),
    GROUPS("Groups", Icons.Default.Layers),
    VOCAB("Vocab", Icons.Default.Search),
    IMPORT("Import", Icons.Default.FileDownload),
    SETTINGS("Settings", Icons.Default.Settings),
}

@Composable
fun KotonohaAppShell(vm: KotonohaViewModel = viewModel()) {
    val state by vm.uiState.collectAsState()
    var activeTab by rememberSaveable { mutableStateOf(MainTab.DASHBOARD) }
    var sessionKind by rememberSaveable { mutableStateOf("none") } // "none", "lessons", "reviews"
    var sessionScopeGroupId by rememberSaveable { mutableStateOf<String?>(null) } // null = combined global

    Box(modifier = Modifier.fillMaxSize()) {
        StarfieldBackdrop()

        when (sessionKind) {
            "lessons" -> LessonSessionScreen(
                state = state,
                scopeGroupId = sessionScopeGroupId,
                onCompleteBatch = { ids ->
                    vm.completeLessonBatch(ids)
                    sessionKind = "none"
                },
                onClose = { sessionKind = "none" },
            )
            "reviews" -> ReviewSessionScreen(
                state = state,
                scopeGroupId = sessionScopeGroupId,
                onSubmitReview = vm::submitItemReview,
                onClose = { sessionKind = "none" },
            )
            else -> Scaffold(
                containerColor = Color.Transparent,
                bottomBar = {
                    NavigationBar(containerColor = HoshizoraColors.CelestialCanvas) {
                        MainTab.entries.forEach { tab ->
                            NavigationBarItem(
                                selected = activeTab == tab,
                                onClick = { activeTab = tab },
                                icon = {
                                    val globalDue = state.dueReviews(null).size
                                    if (tab == MainTab.DASHBOARD && globalDue > 0) {
                                        BadgedBox(
                                            badge = {
                                                Badge(containerColor = HoshizoraColors.TierApprentice) {
                                                    Text("$globalDue")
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
                            onStartLessons = { groupId ->
                                sessionScopeGroupId = groupId
                                sessionKind = "lessons"
                            },
                            onStartReviews = { groupId ->
                                sessionScopeGroupId = groupId
                                sessionKind = "reviews"
                            },
                            onOpenImport = { activeTab = MainTab.IMPORT },
                        )
                        MainTab.GROUPS -> GroupsScreen(
                            state = state,
                            onCreateGroup = vm::createGroup,
                            onStartLessons = { groupId ->
                                sessionScopeGroupId = groupId
                                sessionKind = "lessons"
                            },
                            onStartReviews = { groupId ->
                                sessionScopeGroupId = groupId
                                sessionKind = "reviews"
                            },
                        )
                        MainTab.VOCAB -> BrowseScreen(state = state)
                        MainTab.IMPORT -> ImportScreen(
                            state = state,
                            onImport = { notes, groupId, mode ->
                                vm.addImportedNotes(notes, groupId, mode)
                                activeTab = MainTab.GROUPS
                            },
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

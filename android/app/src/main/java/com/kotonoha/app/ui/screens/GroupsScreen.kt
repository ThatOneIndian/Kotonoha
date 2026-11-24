package com.kotonoha.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kotonoha.app.data.KotonohaUiState
import com.kotonoha.app.domain.GroupCategory
import com.kotonoha.app.domain.GroupProgressionMode
import com.kotonoha.app.domain.StudyGroup
import com.kotonoha.app.ui.theme.HoshizoraColors

@Composable
fun GroupsScreen(
    state: KotonohaUiState,
    onCreateGroup: (String, GroupCategory, GroupProgressionMode) -> StudyGroup,
    onStartLessons: (String) -> Unit,
    onStartReviews: (String) -> Unit,
) {
    var newTitle by remember { mutableStateOf("") }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        item {
            Text(
                "Study Groups",
                color = HoshizoraColors.TextPrimary,
                fontFamily = FontFamily.Serif,
                fontSize = 30.sp,
                fontWeight = FontWeight.SemiBold,
            )
        }

        item {
            Surface(
                color = HoshizoraColors.GlassSurface,
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OutlinedTextField(
                        value = newTitle,
                        onValueChange = { newTitle = it },
                        placeholder = { Text("New Class / JLPT Group...") },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                    Button(
                        onClick = {
                            if (newTitle.isNotBlank()) {
                                onCreateGroup(newTitle.trim(), GroupCategory.CLASS, GroupProgressionMode.OPEN)
                                newTitle = ""
                            }
                        }
                    ) {
                        Text("Create")
                    }
                }
            }
        }

        items(state.groups, key = { it.id }) { group ->
            val items = state.scopedItems(group.id)
            Surface(
                color = HoshizoraColors.GlassSurface,
                shape = RoundedCornerShape(18.dp),
                border = BorderStroke(1.dp, HoshizoraColors.SubtleBorder),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        group.name,
                        color = HoshizoraColors.TextPrimary,
                        fontFamily = FontFamily.Serif,
                        fontSize = 22.sp,
                    )
                    Text("${group.jpSubtitle} • ${items.size} words", color = HoshizoraColors.TextSecondary, fontSize = 13.sp)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { onStartLessons(group.id) }) {
                            Text("Lessons (${state.availableLessons(group.id).size})")
                        }
                        OutlinedButton(onClick = { onStartReviews(group.id) }) {
                            Text("Reviews (${state.dueReviews(group.id).size})")
                        }
                    }
                }
            }
        }
    }
}

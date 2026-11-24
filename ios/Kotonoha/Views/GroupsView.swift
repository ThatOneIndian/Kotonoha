import SwiftUI

struct GroupsView: View {
    @Environment(FlashcardStore.self) private var store
    let onStartLessons: (String) -> Void
    let onStartReviews: (String) -> Void

    @State private var newGroupName: String = ""
    @State private var newCategory: GroupCategory = .classCourse
    @State private var newProgression: GroupProgressionMode = .open
    @State private var shareCodeInput: String = ""
    @State private var showCreateSheet = false

    var body: some View {
        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        HStack {
                            Text("Study Groups")
                                .font(HoshizoraTheme.displayFont(size: 32))
                                .foregroundStyle(HoshizoraTheme.textPrimary)
                            Spacer()
                            Button("+ New Group") {
                                showCreateSheet = true
                            }
                            .buttonStyle(.borderedProminent)
                            .tint(HoshizoraTheme.periwinkle)
                        }

                        // Join Shared Class Group
                        HStack {
                            TextField("Enter Class Share Code (e.g. JAPN3001-L6)", text: $shareCodeInput)
                                .textInputAutocapitalization(.characters)
                                .foregroundStyle(HoshizoraTheme.textPrimary)
                            Button("Join") {
                                shareCodeInput = ""
                            }
                            .buttonStyle(.bordered)
                            .tint(HoshizoraTheme.periwinkle)
                        }
                        .glassCard()

                        ForEach(store.groups) { group in
                            let groupItems = store.scopedItems(for: .group(group.id))
                            VStack(alignment: .leading, spacing: 10) {
                                HStack {
                                    Text(group.name)
                                        .font(HoshizoraTheme.displayFont(size: 22))
                                        .foregroundStyle(HoshizoraTheme.textPrimary)
                                    Spacer()
                                    if let shareCode = group.shareCode {
                                        Text("#\(shareCode)")
                                            .font(HoshizoraTheme.uiFont(size: 11))
                                            .foregroundStyle(HoshizoraTheme.starGold)
                                    }
                                }
                                Text("\(group.jpSubtitle) • \(groupItems.count) items")
                                    .font(HoshizoraTheme.uiFont(size: 13))
                                    .foregroundStyle(HoshizoraTheme.textSecondary)

                                HStack {
                                    Button("Lessons (\(store.availableLessons(for: .group(group.id)).count))") {
                                        onStartLessons(group.id)
                                    }
                                    .buttonStyle(.borderedProminent)
                                    .tint(HoshizoraTheme.tierApprentice)

                                    Button("Reviews (\(store.dueReviews(for: .group(group.id)).count))") {
                                        onStartReviews(group.id)
                                    }
                                    .buttonStyle(.borderedProminent)
                                    .tint(HoshizoraTheme.periwinkle)
                                }
                            }
                            .glassCard()
                        }
                    }
                    .padding(20)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
            .sheet(isPresented: $showCreateSheet) {
                NavigationStack {
                    Form {
                        TextField("Group Name (e.g. JAPN 3001 Lesson 7)", text: $newGroupName)
                        Picker("Category", selection: $newCategory) {
                            ForEach(GroupCategory.allCases) { cat in
                                Text(cat.rawValue).tag(cat)
                            }
                        }
                        Picker("Progression", selection: $newProgression) {
                            ForEach(GroupProgressionMode.allCases) { mode in
                                Text(mode.rawValue).tag(mode)
                            }
                        }
                    }
                    .navigationTitle("New Study Group")
                    .toolbar {
                        ToolbarItem(placement: .confirmationAction) {
                            Button("Create") {
                                guard !newGroupName.trimmingCharacters(in: .whitespaces).isEmpty else { return }
                                store.createGroup(
                                    name: newGroupName,
                                    subtitle: "",
                                    category: newCategory,
                                    progressionMode: newProgression,
                                    shareCode: nil
                                )
                                newGroupName = ""
                                showCreateSheet = false
                            }
                        }
                        ToolbarItem(placement: .cancellationAction) {
                            Button("Cancel") { showCreateSheet = false }
                        }
                    }
                }
            }
        }
    }
}

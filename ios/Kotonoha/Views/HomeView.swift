import SwiftUI

struct HomeView: View {
    @Environment(FlashcardStore.self) private var store
    let onStartLessons: (StudyScope) -> Void
    let onStartReviews: (StudyScope) -> Void
    let onOpenGroups: () -> Void
    let onOpenImport: () -> Void

    var body: some View {
        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        HStack {
                            VStack(alignment: .leading, spacing: 4) {
                                Text("Kotonoha • 言の葉")
                                    .font(HoshizoraTheme.uiFont(size: 13, weight: .medium))
                                    .foregroundStyle(HoshizoraTheme.periwinkle)
                                Text("Konbanwa, \(store.settings.userName)")
                                    .font(HoshizoraTheme.displayFont(size: 30))
                                    .foregroundStyle(HoshizoraTheme.textPrimary)
                            }
                            Spacer()
                            Button(action: onOpenImport) {
                                Label("Import", systemImage: "plus")
                                    .font(HoshizoraTheme.uiFont(size: 13, weight: .semibold))
                            }
                            .buttonStyle(.bordered)
                            .tint(HoshizoraTheme.periwinkle)
                        }

                        // Combined Active Queue
                        HStack(spacing: 12) {
                            QueueCard(
                                subtitle: "COMBINED ACTIVE",
                                title: "Lessons",
                                count: store.availableLessons(for: .global).count,
                                accent: HoshizoraTheme.tierApprentice,
                                actionTitle: "Start Lessons",
                                action: { onStartLessons(.global) }
                            )

                            QueueCard(
                                subtitle: "COMBINED ACTIVE",
                                title: "Reviews",
                                count: store.dueReviews(for: .global).count,
                                accent: HoshizoraTheme.periwinkle,
                                actionTitle: "Start Reviews",
                                action: { onStartReviews(.global) }
                            )
                        }

                        // Study Groups (Buckets)
                        HStack {
                            Text("Your Study Groups")
                                .font(HoshizoraTheme.displayFont(size: 22))
                                .foregroundStyle(HoshizoraTheme.textPrimary)
                            Spacer()
                            Button("Manage", action: onOpenGroups)
                                .font(HoshizoraTheme.uiFont(size: 13))
                                .foregroundStyle(HoshizoraTheme.periwinkle)
                        }

                        ForEach(store.groups) { group in
                            let scope = StudyScope.group(group.id)
                            let groupItems = store.scopedItems(for: scope)
                            let lessons = store.availableLessons(for: scope).count
                            let reviews = store.dueReviews(for: scope).count

                            VStack(alignment: .leading, spacing: 8) {
                                HStack {
                                    Text("\(group.jlptBadge ?? group.category.rawValue) • \(group.progressionMode.rawValue)")
                                        .font(HoshizoraTheme.uiFont(size: 11, weight: .semibold))
                                        .foregroundStyle(group.category == .classCourse ? HoshizoraTheme.tierApprentice : HoshizoraTheme.periwinkle)
                                    Spacer()
                                    if let code = group.shareCode {
                                        Text("#\(code)")
                                            .font(HoshizoraTheme.uiFont(size: 11, weight: .medium))
                                            .foregroundStyle(HoshizoraTheme.starGold)
                                    }
                                }

                                Text(group.name)
                                    .font(HoshizoraTheme.displayFont(size: 20))
                                    .foregroundStyle(HoshizoraTheme.textPrimary)

                                Text("\(group.jpSubtitle) • \(groupItems.count) words")
                                    .font(HoshizoraTheme.uiFont(size: 12))
                                    .foregroundStyle(HoshizoraTheme.textSecondary)

                                HStack(spacing: 10) {
                                    Button("Lessons (\(lessons))") {
                                        onStartLessons(scope)
                                    }
                                    .buttonStyle(.borderedProminent)
                                    .tint(HoshizoraTheme.tierApprentice)
                                    .disabled(lessons == 0)

                                    Button("Reviews (\(reviews))") {
                                        onStartReviews(scope)
                                    }
                                    .buttonStyle(.borderedProminent)
                                    .tint(HoshizoraTheme.periwinkle)
                                    .disabled(reviews == 0)
                                }
                                .padding(.top, 4)
                            }
                            .glassCard()
                        }
                    }
                    .padding(20)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
        }
    }
}

private struct QueueCard: View {
    let subtitle: String
    let title: String
    let count: Int
    let accent: Color
    let actionTitle: String
    let action: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(subtitle)
                .font(HoshizoraTheme.uiFont(size: 10, weight: .semibold))
                .foregroundStyle(accent)
            HStack(alignment: .firstTextBaseline) {
                Text(title)
                    .font(HoshizoraTheme.displayFont(size: 22))
                    .foregroundStyle(HoshizoraTheme.textPrimary)
                Spacer()
                Text("\(count)")
                    .font(HoshizoraTheme.uiFont(size: 24, weight: .bold))
                    .foregroundStyle(HoshizoraTheme.textPrimary)
            }
            Button(action: action) {
                Text(actionTitle)
                    .font(HoshizoraTheme.uiFont(size: 13, weight: .semibold))
                    .foregroundStyle(HoshizoraTheme.canvas)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 9)
                    .background(count > 0 ? accent : HoshizoraTheme.textMuted)
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
            }
            .disabled(count == 0)
        }
        .frame(maxWidth: .infinity)
        .glassCard()
    }
}

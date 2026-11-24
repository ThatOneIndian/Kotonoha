import SwiftUI

struct HomeView: View {
    @Environment(FlashcardStore.self) private var store
    let onStartLessons: () -> Void
    let onStartReviews: () -> Void
    let onOpenAnkiImport: () -> Void

    private var levelOneItems: [VocabItem] {
        store.items.filter { $0.level == 1 }
    }

    private var levelOneGuruCount: Int {
        levelOneItems.filter { $0.srsStage >= .guru1 }.count
    }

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
                            Button(action: onOpenAnkiImport) {
                                Label("Anki", systemImage: "square.and.arrow.down")
                                    .font(HoshizoraTheme.uiFont(size: 13, weight: .semibold))
                            }
                            .buttonStyle(.bordered)
                            .tint(HoshizoraTheme.periwinkle)
                        }

                        // Lessons & Reviews Hero Cards
                        HStack(spacing: 12) {
                            QueueCard(
                                subtitle: "BATCH OF \(store.settings.lessonBatchSize)",
                                title: "Lessons",
                                count: store.availableLessons.count,
                                accent: HoshizoraTheme.tierApprentice,
                                actionTitle: "Start Lessons",
                                action: onStartLessons
                            )

                            QueueCard(
                                subtitle: "TYPED KANA & EN",
                                title: "Reviews",
                                count: store.dueReviews.count,
                                accent: HoshizoraTheme.periwinkle,
                                actionTitle: "Start Reviews",
                                action: onStartReviews
                            )
                        }

                        // Level Progress Bar
                        VStack(alignment: .leading, spacing: 10) {
                            HStack {
                                Text("Level 1 Vocabulary")
                                    .font(HoshizoraTheme.displayFont(size: 20))
                                    .foregroundStyle(HoshizoraTheme.textPrimary)
                                Spacer()
                                Text("\(levelOneGuruCount)/\(levelOneItems.count) Guru’d")
                                    .font(HoshizoraTheme.uiFont(size: 13))
                                    .foregroundStyle(HoshizoraTheme.textSecondary)
                            }
                            ProgressView(
                                value: Double(levelOneGuruCount),
                                total: Double(max(1, levelOneItems.count))
                            )
                            .tint(HoshizoraTheme.tierGuru)
                            Text("Guru \(Int(store.settings.guruUnlockThreshold * 100))% of Level 1 vocabulary to unlock Level 2.")
                                .font(HoshizoraTheme.uiFont(size: 12))
                                .foregroundStyle(HoshizoraTheme.textMuted)
                        }
                        .glassCard()

                        // 5-Tier SRS Spread
                        VStack(alignment: .leading, spacing: 10) {
                            Text("SRS Progression")
                                .font(HoshizoraTheme.displayFont(size: 20))
                                .foregroundStyle(HoshizoraTheme.textPrimary)

                            LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                                TierTile(label: "Apprentice", count: store.tierCount(.apprentice), color: HoshizoraTheme.tierApprentice)
                                TierTile(label: "Guru", count: store.tierCount(.guru), color: HoshizoraTheme.tierGuru)
                                TierTile(label: "Master", count: store.tierCount(.master), color: HoshizoraTheme.tierMaster)
                                TierTile(label: "Enlightened", count: store.tierCount(.enlightened), color: HoshizoraTheme.tierEnlightened)
                                TierTile(label: "Burned", count: store.tierCount(.burned), color: HoshizoraTheme.tierBurned)
                            }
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

private struct TierTile: View {
    let label: String
    let count: Int
    let color: Color

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text("\(count)")
                    .font(HoshizoraTheme.uiFont(size: 20, weight: .bold))
                    .foregroundStyle(HoshizoraTheme.textPrimary)
                Text(label)
                    .font(HoshizoraTheme.uiFont(size: 13, weight: .medium))
                    .foregroundStyle(color)
            }
            Spacer()
        }
        .glassCard()
    }
}

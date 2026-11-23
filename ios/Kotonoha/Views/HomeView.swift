import SwiftUI

struct HomeView: View {
    @Environment(FlashcardStore.self) private var store
    let onStartStudy: (String) -> Void

    var body: some View {
        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 20) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text("Kotonoha • 言の葉")
                                .font(HoshizoraTheme.uiFont(size: 13, weight: .medium))
                                .foregroundStyle(HoshizoraTheme.periwinkle)
                            Text("Konbanwa, \(store.settings.userName)")
                                .font(HoshizoraTheme.displayFont(size: 32))
                                .foregroundStyle(HoshizoraTheme.textPrimary)
                        }

                        HStack(spacing: 12) {
                            StatCard(title: "DUE NOW", value: "\(store.totalDueCount)", accent: HoshizoraTheme.periwinkle)
                            StatCard(title: "TOTAL CARDS", value: "\(store.cards.count)", accent: HoshizoraTheme.textPrimary)
                            StatCard(title: "REVIEWS", value: "\(store.reviewLogs.count)", accent: HoshizoraTheme.ratingEasy)
                        }

                        VStack(alignment: .leading, spacing: 12) {
                            Text("Daily Study Queue")
                                .font(HoshizoraTheme.displayFont(size: 22))
                                .foregroundStyle(HoshizoraTheme.textPrimary)
                            Text("Review scheduled cards across all \(store.decks.count) decks with Anki SM-2 intervals.")
                                .font(HoshizoraTheme.uiFont(size: 14))
                                .foregroundStyle(HoshizoraTheme.textSecondary)

                            Button {
                                onStartStudy("all")
                            } label: {
                                Text("Study All Due (\(store.totalDueCount))")
                                    .font(HoshizoraTheme.uiFont(size: 15, weight: .semibold))
                                    .foregroundStyle(HoshizoraTheme.canvas)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 12)
                                    .background(HoshizoraTheme.periwinkle)
                                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            }
                        }
                        .glassCard()
                    }
                    .padding(20)
                }
            }
            .toolbar(.hidden, for: .navigationBar)
        }
    }
}

private struct StatCard: View {
    let title: String
    let value: String
    let accent: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(value)
                .font(HoshizoraTheme.uiFont(size: 24, weight: .semibold))
                .foregroundStyle(accent)
            Text(title)
                .font(HoshizoraTheme.uiFont(size: 11, weight: .medium))
                .foregroundStyle(HoshizoraTheme.textMuted)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .glassCard()
    }
}

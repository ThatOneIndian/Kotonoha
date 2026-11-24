import SwiftUI

struct LevelsView: View {
    @Environment(FlashcardStore.self) private var store

    private var levels: [Int] {
        Array(Set(store.items.map(\.level))).sorted()
    }

    var body: some View {
        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        Text("Levels")
                            .font(HoshizoraTheme.displayFont(size: 32))
                            .foregroundStyle(HoshizoraTheme.textPrimary)

                        ForEach(levels, id: \.self) { level in
                            let levelItems = store.items.filter { $0.level == level }
                            let unlocked = levelItems.contains(where: \.unlocked)
                            let guruCount = levelItems.filter { $0.srsStage >= .guru1 }.count

                            VStack(alignment: .leading, spacing: 12) {
                                HStack {
                                    Text(unlocked ? "Level \(level)" : "Level \(level) • Locked")
                                        .font(HoshizoraTheme.displayFont(size: 22))
                                        .foregroundStyle(HoshizoraTheme.textPrimary)
                                    Spacer()
                                    Text("\(guruCount)/\(levelItems.count) Guru+")
                                        .font(HoshizoraTheme.uiFont(size: 13))
                                        .foregroundStyle(HoshizoraTheme.textSecondary)
                                }

                                ForEach(levelItems) { item in
                                    HStack {
                                        VStack(alignment: .leading, spacing: 2) {
                                            Text(item.word)
                                                .font(HoshizoraTheme.uiFont(size: 20, weight: .medium))
                                                .foregroundStyle(HoshizoraTheme.textPrimary)
                                            Text("\(item.readings.joined(separator: ", ")) • \(item.meanings.joined(separator: ", "))")
                                                .font(HoshizoraTheme.uiFont(size: 13))
                                                .foregroundStyle(HoshizoraTheme.textSecondary)
                                        }
                                        Spacer()
                                        Text(item.unlocked ? item.srsStage.title : "Locked")
                                            .font(HoshizoraTheme.uiFont(size: 12, weight: .semibold))
                                            .foregroundStyle(HoshizoraTheme.color(for: item.tier))
                                    }
                                    .padding(12)
                                    .background(HoshizoraTheme.elevatedSurface)
                                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                                }
                            }
                            .opacity(unlocked ? 1.0 : 0.65)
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

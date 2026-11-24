import SwiftUI

struct BrowseCardsView: View {
    @Environment(FlashcardStore.self) private var store
    @State private var query: String = ""

    private var filteredItems: [VocabItem] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return store.items }
        return store.items.filter { item in
            item.word.localizedCaseInsensitiveContains(trimmed)
                || item.readings.contains { $0.localizedCaseInsensitiveContains(trimmed) }
                || item.meanings.contains { $0.localizedCaseInsensitiveContains(trimmed) }
        }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        ForEach(filteredItems) { item in
                            HStack {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(item.readings.joined(separator: " / "))
                                        .font(HoshizoraTheme.uiFont(size: 12))
                                        .foregroundStyle(HoshizoraTheme.periwinkle)
                                    Text(item.word)
                                        .font(HoshizoraTheme.uiFont(size: 22, weight: .medium))
                                        .foregroundStyle(HoshizoraTheme.textPrimary)
                                    Text(item.meanings.joined(separator: ", "))
                                        .font(HoshizoraTheme.uiFont(size: 14))
                                        .foregroundStyle(HoshizoraTheme.textSecondary)
                                }
                                Spacer()
                                VStack(alignment: .trailing, spacing: 4) {
                                    Text("Lv. \(item.level)")
                                        .font(HoshizoraTheme.uiFont(size: 11))
                                        .foregroundStyle(HoshizoraTheme.textMuted)
                                    Text(item.unlocked ? item.srsStage.title : "Locked")
                                        .font(HoshizoraTheme.uiFont(size: 12, weight: .semibold))
                                        .foregroundStyle(HoshizoraTheme.color(for: item.tier))
                                }
                            }
                            .glassCard()
                        }
                    }
                    .padding(20)
                }
            }
            .navigationTitle("Vocabulary")
            .searchable(text: $query, prompt: "Search word, reading, or meaning")
        }
    }
}

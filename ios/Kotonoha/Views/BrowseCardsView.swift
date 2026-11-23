import SwiftUI

struct BrowseCardsView: View {
    @Environment(FlashcardStore.self) private var store
    @State private var query: String = ""

    private var filteredCards: [Flashcard] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return store.cards }
        return store.cards.filter { card in
            card.kanji.localizedCaseInsensitiveContains(trimmed)
                || card.furigana.localizedCaseInsensitiveContains(trimmed)
                || card.meaning.localizedCaseInsensitiveContains(trimmed)
                || (card.romaji?.localizedCaseInsensitiveContains(trimmed) ?? false)
        }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 12) {
                        ForEach(filteredCards) { card in
                            HStack {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(card.furigana)
                                        .font(HoshizoraTheme.uiFont(size: 12))
                                        .foregroundStyle(HoshizoraTheme.periwinkle)
                                    Text(card.kanji)
                                        .font(HoshizoraTheme.uiFont(size: 22, weight: .medium))
                                        .foregroundStyle(HoshizoraTheme.textPrimary)
                                    Text(card.meaning)
                                        .font(HoshizoraTheme.uiFont(size: 14))
                                        .foregroundStyle(HoshizoraTheme.textSecondary)
                                }
                                Spacer()
                                Text(card.srs.status.rawValue.uppercased())
                                    .font(HoshizoraTheme.uiFont(size: 11, weight: .semibold))
                                    .foregroundStyle(HoshizoraTheme.periwinkle)
                            }
                            .glassCard()
                        }
                    }
                    .padding(20)
                }
            }
            .navigationTitle("Cards")
            .searchable(text: $query, prompt: "Search kanji, kana, or meaning")
        }
    }
}

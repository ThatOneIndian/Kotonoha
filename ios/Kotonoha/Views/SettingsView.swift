import SwiftUI

struct SettingsView: View {
    @Environment(FlashcardStore.self) private var store

    var body: some View {
        @Bindable var bindableStore = store

        NavigationStack {
            ZStack {
                StarfieldView()

                ScrollView {
                    VStack(alignment: .leading, spacing: 16) {
                        Text("Settings")
                            .font(HoshizoraTheme.displayFont(size: 32))
                            .foregroundStyle(HoshizoraTheme.textPrimary)

                        VStack(spacing: 16) {
                            Toggle("Show Furigana on Front", isOn: $bindableStore.settings.showFuriganaOnFront)
                                .tint(HoshizoraTheme.periwinkle)

                            Toggle("Show Romaji on Back", isOn: $bindableStore.settings.showRomaji)
                                .tint(HoshizoraTheme.periwinkle)

                            Stepper(
                                "Daily New Limit: \(store.settings.dailyNewLimit)",
                                value: $bindableStore.settings.dailyNewLimit,
                                in: 0...500,
                                step: 5
                            )
                        }
                        .foregroundStyle(HoshizoraTheme.textPrimary)
                        .glassCard()

                        Button(role: .destructive) {
                            store.resetToSeedData()
                        } label: {
                            Text("Reset to Seed Decks")
                                .font(HoshizoraTheme.uiFont(size: 15, weight: .medium))
                                .frame(maxWidth: .infinity)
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

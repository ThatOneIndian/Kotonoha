import SwiftUI

struct StudySessionRoute: Identifiable {
    let id: String // deckId or "all"
}

struct RootTabView: View {
    @Environment(FlashcardStore.self) private var store
    @State private var selectedTab: Int = 0
    @State private var activeStudyRoute: StudySessionRoute?

    var body: some View {
        TabView(selection: $selectedTab) {
            HomeView(onStartStudy: { deckId in
                activeStudyRoute = StudySessionRoute(id: deckId)
            })
            .tabItem {
                Label("Home", systemImage: "house.fill")
            }
            .tag(0)

            DecksView(onStartStudy: { deckId in
                activeStudyRoute = StudySessionRoute(id: deckId)
            })
            .tabItem {
                Label("Decks", systemImage: "square.stack.3d.up.fill")
            }
            .badge(store.totalDueCount)
            .tag(1)

            BrowseCardsView()
                .tabItem {
                    Label("Cards", systemImage: "magnifyingglass")
                }
                .tag(2)

            SettingsView()
                .tabItem {
                    Label("Settings", systemImage: "gearshape.fill")
                }
                .tag(3)
        }
        .tint(HoshizoraTheme.periwinkle)
        .fullScreenCover(item: $activeStudyRoute) { route in
            StudySessionView(deckId: route.id)
                .environment(store)
        }
    }
}

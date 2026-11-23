import SwiftUI

@main
struct KotonohaApp: App {
    @State private var store = FlashcardStore()

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .environment(store)
                .preferredColorScheme(.dark)
        }
    }
}

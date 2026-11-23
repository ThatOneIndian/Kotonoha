import SwiftUI

struct StarfieldView: View {
    private struct Star {
        let u: CGFloat
        let v: CGFloat
        let radius: CGFloat
        let opacity: Double
    }

    private let stars: [Star] = (0..<120).map { index in
        // Deterministic pseudo-random layout so the backdrop never flickers across redraws
        let seed = Double((index * 7919) % 10_000) / 10_000.0
        let seedY = Double((index * 6271 + 131) % 10_000) / 10_000.0
        let sizeSeed = Double((index * 3571 + 47) % 100) / 100.0
        return Star(
            u: CGFloat(seed),
            v: CGFloat(seedY),
            radius: CGFloat(0.5 + sizeSeed * 1.5),
            opacity: 0.15 + sizeSeed * 0.65
        )
    }

    var body: some View {
        ZStack {
            HoshizoraTheme.canvas
            Canvas { context, size in
                for star in stars {
                    let rect = CGRect(
                        x: star.u * size.width,
                        y: star.v * size.height,
                        width: star.radius * 2,
                        height: star.radius * 2
                    )
                    context.fill(
                        Path(ellipseIn: rect),
                        with: .color(HoshizoraTheme.starGold.opacity(star.opacity))
                    )
                }
            }
        }
        .ignoresSafeArea()
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

import SwiftUI

enum HoshizoraTheme {
    // Celestial Canvas & Glass Surfaces
    static let canvas = Color(red: 0x0B / 255.0, green: 0x0C / 255.0, blue: 0x1A / 255.0)
    static let glassSurface = Color(red: 0x12 / 255.0, green: 0x13 / 255.0, blue: 0x2A / 255.0)
    static let elevatedSurface = Color(red: 0x16 / 255.0, green: 0x18 / 255.0, blue: 0x36 / 255.0)
    static let subtleBorder = Color.white.opacity(0.08)
    static let starGold = Color(red: 0xF5 / 255.0, green: 0xE9 / 255.0, blue: 0xC9 / 255.0)

    // Hoshizora x WaniKani 5-Tier SRS Colors
    static let tierLocked = Color.white.opacity(0.28)
    static let tierApprentice = Color(red: 0xF4 / 255.0, green: 0x72 / 255.0, blue: 0xB6 / 255.0)
    static let tierGuru = Color(red: 0xA8 / 255.0, green: 0x55 / 255.0, blue: 0xF7 / 255.0)
    static let tierMaster = Color(red: 0x7C / 255.0, green: 0x9E / 255.0, blue: 0xF8 / 255.0)
    static let tierEnlightened = Color(red: 0x38 / 255.0, green: 0xBD / 255.0, blue: 0xF8 / 255.0)
    static let tierBurned = starGold

    static let periwinkle = tierMaster
    static let statusCorrect = Color(red: 0x34 / 255.0, green: 0xC7 / 255.0, blue: 0x59 / 255.0)
    static let statusWrong = Color(red: 1.0, green: 0x3B / 255.0, blue: 0x30 / 255.0)

    static let textPrimary = Color(red: 0xF5 / 255.0, green: 0xF6 / 255.0, blue: 0xFA / 255.0)
    static let textSecondary = Color.white.opacity(0.70)
    static let textMuted = Color.white.opacity(0.42)

    static func color(for tier: SrsTier) -> Color {
        switch tier {
        case .locked: tierLocked
        case .lesson, .apprentice: tierApprentice
        case .guru: tierGuru
        case .master: tierMaster
        case .enlightened: tierEnlightened
        case .burned: tierBurned
        }
    }

    static func displayFont(size: CGFloat) -> Font {
        .system(size: size, weight: .semibold, design: .serif)
    }

    static func uiFont(size: CGFloat, weight: Font.Weight = .regular) -> Font {
        .system(size: size, weight: weight, design: .rounded)
    }
}

struct GlassCardModifier: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(16)
            .background(HoshizoraTheme.glassSurface)
            .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 18, style: .continuous)
                    .stroke(HoshizoraTheme.subtleBorder, lineWidth: 1)
            )
    }
}

extension View {
    func glassCard() -> some View {
        modifier(GlassCardModifier())
    }
}

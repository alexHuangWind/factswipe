import SwiftUI

enum AppTheme {
    static let background = Color(red: 0.027, green: 0.031, blue: 0.051)
    static let panel = Color.white.opacity(0.055)
    static let border = Color.white.opacity(0.10)
    static let muted = Color(red: 0.63, green: 0.63, blue: 0.67)
    static let cyan = Color(red: 0.65, green: 0.95, blue: 0.99)
    static let green = Color(red: 0.06, green: 0.73, blue: 0.51)
    static let red = Color(red: 0.88, green: 0.11, blue: 0.28)
}

extension Category {
    var colors: [Color] {
        switch self {
        case .politics: [.indigo, .pink]
        case .tech: [.teal, .blue]
        case .entertainment: [.pink, .orange]
        case .finance: [.green, .yellow]
        case .health: [.green, .cyan]
        case .history: [.brown, .orange]
        case .aiImage: [.purple, .cyan]
        case .society: [.gray, .red]
        case .science: [.blue, .purple]
        }
    }
}

extension View {
    func panelStyle(cornerRadius: CGFloat = 24) -> some View {
        background(AppTheme.panel)
            .clipShape(RoundedRectangle(cornerRadius: cornerRadius, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
                    .stroke(AppTheme.border, lineWidth: 1)
            )
    }
}


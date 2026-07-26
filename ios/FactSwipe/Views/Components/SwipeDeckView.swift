import SwiftUI

struct SwipeDeckView: View {
    let cards: [Card]
    let activeIndex: Int
    let disabled: Bool
    let onDecision: (Guess) -> Void

    var body: some View {
        ZStack {
            ForEach(Array(visibleCards.enumerated()).reversed(), id: \.element.id) { index, card in
                SwipeCardView(
                    card: card,
                    stackOffset: index,
                    enabled: index == 0 && !disabled,
                    onDecision: onDecision
                )
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private var visibleCards: [Card] {
        Array(cards.dropFirst(activeIndex).prefix(3))
    }
}

private struct SwipeCardView: View {
    let card: Card
    let stackOffset: Int
    let enabled: Bool
    let onDecision: (Guess) -> Void

    @State private var offset: CGSize = .zero

    var body: some View {
        CardShell(card: card, offset: offset)
            .offset(x: offset.width, y: enabled ? offset.height : CGFloat(stackOffset * 18))
            .rotationEffect(.degrees(enabled ? Double(offset.width / 18) : 0))
            .scaleEffect(1 - CGFloat(stackOffset) * 0.055)
            .gesture(enabled ? dragGesture : nil)
            .animation(.spring(response: 0.35, dampingFraction: 0.78), value: offset)
            .zIndex(Double(10 - stackOffset))
    }

    private var dragGesture: some Gesture {
        DragGesture()
            .onChanged { value in offset = value.translation }
            .onEnded { _ in finishDrag() }
    }

    private func finishDrag() {
        let guess: Guess?
        if offset.height < -110, abs(offset.height) > abs(offset.width) * 0.75 {
            guess = .skip
        } else if offset.width > 110 {
            guess = .real
        } else if offset.width < -110 {
            guess = .fake
        } else {
            guess = nil
        }

        guard let guess else {
            offset = .zero
            return
        }
        switch guess {
        case .real: offset = CGSize(width: 540, height: 24)
        case .fake: offset = CGSize(width: -540, height: 24)
        case .skip: offset = CGSize(width: 0, height: -640)
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.18) {
            onDecision(guess)
        }
    }
}

private struct CardShell: View {
    let card: Card
    let offset: CGSize

    var body: some View {
        VStack(spacing: 0) {
            imageArea
            textArea
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(red: 0.09, green: 0.09, blue: 0.11))
        .clipShape(RoundedRectangle(cornerRadius: 28, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 28, style: .continuous)
                .stroke(AppTheme.border, lineWidth: 1)
        )
        .overlay(stickers)
    }

    private var imageArea: some View {
        ZStack {
            LinearGradient(colors: card.category.colors, startPoint: .topLeading, endPoint: .bottomTrailing)
            Text(card.category.label)
                .font(.headline.weight(.black))
                .foregroundStyle(.white.opacity(0.72))
            if let url = imageURL {
                AsyncImage(url: url) { image in
                    image.resizable().scaledToFill()
                } placeholder: {
                    Color.clear
                }
            }
        }
        .frame(height: 250)
        .clipped()
    }

    private var textArea: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text(card.category.label)
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AppTheme.cyan)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 6)
                    .background(Color.white.opacity(0.10))
                    .clipShape(Capsule())
                Spacer()
                Text(String(repeating: "★", count: card.difficulty))
                    .font(.caption)
                    .foregroundStyle(.yellow)
            }
            Text(card.title)
                .font(.title2.weight(.black))
                .lineSpacing(2)
                .foregroundStyle(.white)
            Text(card.summary)
                .font(.body)
                .lineSpacing(4)
                .foregroundStyle(Color.white.opacity(0.78))
                .lineLimit(5)
            Spacer()
            if let credit = card.imageCredit {
                Text(credit)
                    .font(.caption)
                    .foregroundStyle(AppTheme.muted)
            }
        }
        .padding(22)
    }

    private var stickers: some View {
        ZStack(alignment: .top) {
            sticker("假的", color: AppTheme.red, opacity: fakeOpacity, alignment: .topLeading)
            sticker("真的", color: AppTheme.green, opacity: realOpacity, alignment: .topTrailing)
            sticker("跳过", color: .gray, opacity: skipOpacity, alignment: .top)
        }
    }

    private func sticker(_ text: String, color: Color, opacity: Double, alignment: Alignment) -> some View {
        Text(text)
            .font(.title2.weight(.black))
            .foregroundStyle(.white)
            .padding(.horizontal, 16)
            .padding(.vertical, 8)
            .background(color)
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .opacity(opacity)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: alignment)
            .padding(20)
    }

    private var fakeOpacity: Double { min(max(Double((-offset.width - 48) / 112), 0), 1) }
    private var realOpacity: Double { min(max(Double((offset.width - 48) / 112), 0), 1) }
    private var skipOpacity: Double { min(max(Double((-offset.height - 48) / 112), 0), 1) }

    private var imageURL: URL? {
        guard let value = card.imageUrl else { return nil }
        if value.hasPrefix("http") {
            return URL(string: value)
        }
        return URL(string: "http://localhost:3000\(value)")
    }
}


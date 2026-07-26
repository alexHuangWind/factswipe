import SwiftUI

struct FeedbackSheetView: View {
    let feedback: FeedbackState
    let onFeedback: (Bool) -> Void
    let onNext: () -> Void

    @Environment(\.dismiss) private var dismiss
    @Environment(\.openURL) private var openURL
    @State private var feedbackSent: Bool?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                resultHeader
                explanationBlock
                sourceButton
                feedbackButtons
                Button {
                    dismiss()
                    onNext()
                } label: {
                    Text("下一张")
                        .font(.headline.weight(.black))
                        .frame(maxWidth: .infinity)
                        .frame(height: 52)
                }
                .buttonStyle(.borderedProminent)
                .tint(AppTheme.cyan)
                .foregroundStyle(.black)
            }
            .padding(20)
        }
        .presentationDetents([.medium, .large])
        .presentationBackground(AppTheme.background)
    }

    private var resultHeader: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(feedback.result.correct == true ? "答对了" : "答错了")
                .font(.system(size: 38, weight: .black))
                .foregroundStyle(feedback.result.correct == true ? AppTheme.green : AppTheme.red)
            Text("正确答案: \(feedback.result.verdict.label)")
                .font(.headline.weight(.black))
                .foregroundStyle(.white)
        }
    }

    private var explanationBlock: some View {
        VStack(alignment: .leading, spacing: 14) {
            DetailRow(title: "迷惑点", text: feedback.result.misleadingPoints)
            DetailRow(title: "识别技巧", text: feedback.result.tip)
            DetailRow(title: "证据", text: feedback.result.evidence)
        }
        .padding(16)
        .panelStyle(cornerRadius: 20)
    }

    private var sourceButton: some View {
        Button {
            if let url = URL(string: feedback.result.sourceUrl) {
                openURL(url)
            }
        } label: {
            HStack {
                Image(systemName: "safari.fill")
                Text(feedback.result.sourceName)
                    .lineLimit(1)
                Spacer()
                Image(systemName: "arrow.up.right")
            }
            .font(.subheadline.weight(.bold))
            .foregroundStyle(AppTheme.cyan)
            .padding(14)
            .panelStyle(cornerRadius: 16)
        }
        .buttonStyle(.plain)
    }

    private var feedbackButtons: some View {
        HStack(spacing: 12) {
            valueButton(title: "值得练", icon: "hand.thumbsup.fill", value: true)
            valueButton(title: "不值得", icon: "hand.thumbsdown.fill", value: false)
        }
    }

    private func valueButton(title: String, icon: String, value: Bool) -> some View {
        Button {
            feedbackSent = value
            onFeedback(value)
        } label: {
            Label(title, systemImage: icon)
                .font(.subheadline.weight(.black))
                .frame(maxWidth: .infinity)
                .frame(height: 46)
        }
        .buttonStyle(.plain)
        .foregroundStyle(feedbackSent == value ? .black : .white)
        .background(feedbackSent == value ? AppTheme.cyan : Color.white.opacity(0.08))
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
    }
}

private struct DetailRow: View {
    let title: String
    let text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(title)
                .font(.caption.weight(.black))
                .foregroundStyle(AppTheme.muted)
            Text(text)
                .font(.body)
                .lineSpacing(4)
                .foregroundStyle(.white)
        }
    }
}


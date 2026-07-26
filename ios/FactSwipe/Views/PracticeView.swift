import SwiftUI

struct PracticeView: View {
    @ObservedObject var viewModel: PracticeViewModel

    var body: some View {
        ZStack {
            AppTheme.background.ignoresSafeArea()
            VStack(spacing: 0) {
                header
                content
            }
            .padding(.horizontal, 16)
            .padding(.top, 18)
        }
        .task { await viewModel.loadCards() }
        .sheet(item: Binding(
            get: { viewModel.state.feedback },
            set: { _ in }
        )) { feedback in
            FeedbackSheetView(
                feedback: feedback,
                onFeedback: { value in Task { await viewModel.sendFeedback(value) } },
                onNext: { viewModel.nextCard() }
            )
        }
    }

    private var header: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: 3) {
                Text("FactSwipe")
                    .font(.largeTitle.weight(.black))
                    .foregroundStyle(.white)
                Text("每天 3 分钟,练会识别真假新闻")
                    .font(.caption)
                    .foregroundStyle(AppTheme.muted)
            }
            Spacer()
            Text(progressText)
                .font(.headline.weight(.black))
                .foregroundStyle(.white)
        }
    }

    @ViewBuilder
    private var content: some View {
        if viewModel.state.loading {
            CenteredStateView(title: "正在洗牌", message: "今日训练卡片加载中")
        } else if let error = viewModel.state.error, viewModel.state.cards.isEmpty {
            CenteredStateView(title: "加载失败", message: error)
        } else if viewModel.state.cards.isEmpty {
            CenteredStateView(title: "今天暂无卡片", message: "明天再来看看")
        } else if viewModel.state.completed {
            CompletionView(
                attempted: viewModel.state.attempted,
                correct: viewModel.state.correct
            )
        } else {
            trainingArea
        }
    }

    private var trainingArea: some View {
        VStack(spacing: 0) {
            SwipeDeckView(
                cards: viewModel.state.cards,
                activeIndex: viewModel.state.activeIndex,
                disabled: viewModel.state.submitting || viewModel.state.feedback != nil,
                onDecision: { guess in Task { await viewModel.submitDecision(guess) } }
            )
            .padding(.top, 18)

            if let error = viewModel.state.error {
                Text(error)
                    .font(.caption)
                    .foregroundStyle(.red)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.top, 8)
            }

            HStack(spacing: 12) {
                PrimaryActionButton(title: "假", color: AppTheme.red) {
                    Task { await viewModel.submitDecision(.fake) }
                }
                PrimaryActionButton(title: "跳过", color: .gray) {
                    Task { await viewModel.submitDecision(.skip) }
                }
                .frame(width: 92)
                PrimaryActionButton(title: "真", color: AppTheme.green) {
                    Task { await viewModel.submitDecision(.real) }
                }
            }
            .disabled(viewModel.state.submitting)
            .padding(.top, 16)
            .padding(.bottom, 10)
        }
    }

    private var progressText: String {
        if viewModel.state.loading || viewModel.state.cards.isEmpty {
            "第 0/20 张"
        } else if viewModel.state.completed {
            "20/20 完成"
        } else {
            "第 \(viewModel.state.progressCurrent)/\(viewModel.state.progressTotal) 张"
        }
    }
}

private struct CompletionView: View {
    let attempted: Int
    let correct: Int

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("今日完成")
                .font(.headline.weight(.black))
                .foregroundStyle(AppTheme.cyan)
            Text("\(accuracy)%")
                .font(.system(size: 64, weight: .black))
                .foregroundStyle(.white)
            Text("今日正确率,答对 \(correct)/\(attempted)")
                .font(.title3)
                .foregroundStyle(Color.white.opacity(0.78))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
    }

    private var accuracy: Int {
        attempted == 0 ? 0 : correct * 100 / attempted
    }
}


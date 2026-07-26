import SwiftUI

struct LeaderboardView: View {
    @ObservedObject var viewModel: LeaderboardViewModel

    var body: some View {
        ZStack {
            AppTheme.background.ignoresSafeArea()
            VStack(alignment: .leading, spacing: 0) {
                Text("今日最迷惑 Top 10")
                    .font(.title.weight(.black))
                    .foregroundStyle(.white)
                Text("按错误率、训练价值和完成度综合排序")
                    .font(.caption)
                    .foregroundStyle(AppTheme.muted)
                content
            }
            .padding(.horizontal, 16)
            .padding(.top, 18)
        }
        .task { await viewModel.refresh() }
    }

    @ViewBuilder
    private var content: some View {
        if viewModel.state.loading {
            CenteredStateView(title: "正在生成榜单", message: "同步今日训练数据中")
        } else if let error = viewModel.state.error {
            CenteredStateView(title: "加载失败", message: error)
        } else if viewModel.state.entries.isEmpty {
            CenteredStateView(title: "今天暂无榜单", message: "等更多人训练后再来看看")
        } else {
            ScrollView {
                LazyVStack(spacing: 12) {
                    ForEach(Array(viewModel.state.entries.enumerated()), id: \.element.id) { index, entry in
                        LeaderboardCard(rank: index + 1, entry: entry)
                    }
                }
                .padding(.top, 16)
                .padding(.bottom, 16)
            }
        }
    }
}

private struct LeaderboardCard: View {
    let rank: Int
    let entry: LeaderboardEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top, spacing: 12) {
                Text("\(rank)")
                    .font(.title2.weight(.black))
                    .foregroundStyle(.white)
                    .frame(width: 30, alignment: .leading)
                VStack(alignment: .leading, spacing: 6) {
                    HStack {
                        Text(entry.card.category.label)
                            .font(.caption.weight(.black))
                            .foregroundStyle(Color.white.opacity(0.78))
                        if rank == 1 {
                            Text("今日最迷惑")
                                .font(.caption.weight(.black))
                                .foregroundStyle(.yellow)
                        }
                    }
                    Text(entry.card.title)
                        .font(.headline.weight(.black))
                        .foregroundStyle(.white)
                        .lineLimit(2)
                }
            }
            HStack(spacing: 10) {
                InfoTile(title: "错误率", value: "\(percent(entry.errorRate)) 的人被骗")
                InfoTile(title: "作答人数", value: "\(entry.attempts) 人")
            }
            HStack {
                Text("训练价值分")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(AppTheme.muted)
                Spacer()
                Text("\(score)")
                    .font(.headline.weight(.black))
                    .foregroundStyle(AppTheme.cyan)
            }
            ProgressView(value: Double(score), total: 100)
                .tint(AppTheme.cyan)
        }
        .padding(16)
        .panelStyle(cornerRadius: 24)
    }

    private var score: Int {
        min(max(Int((entry.score * 100).rounded()), 0), 100)
    }

    private func percent(_ value: Double) -> String {
        "\(Int((value * 100).rounded()))%"
    }
}


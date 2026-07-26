import SwiftUI

struct StatsView: View {
    @ObservedObject var viewModel: StatsViewModel

    var body: some View {
        ZStack {
            AppTheme.background.ignoresSafeArea()
            VStack(alignment: .leading, spacing: 0) {
                Text("我的训练统计")
                    .font(.title.weight(.black))
                    .foregroundStyle(.white)
                Text("匿名记录保存在本机")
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
            CenteredStateView(title: "正在读取统计", message: "同步你的训练记录中")
        } else if let error = viewModel.state.error {
            CenteredStateView(title: "加载失败", message: error)
        } else {
            statsContent
        }
    }

    private var statsContent: some View {
        VStack(spacing: 16) {
            VStack(alignment: .leading, spacing: 10) {
                Text("今日正确率")
                    .font(.caption.weight(.black))
                    .foregroundStyle(AppTheme.cyan)
                Text(viewModel.state.accuracyLabel)
                    .font(.system(size: 62, weight: .black))
                    .foregroundStyle(.white)
                Text(viewModel.state.stats?.todayAccuracy == nil ? "今天还没有有效作答" : "继续保持对标题和来源的双重核对")
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.muted)
                HStack(spacing: 10) {
                    InfoTile(title: "连续打卡", value: "\(viewModel.state.stats?.streak ?? 0) 天")
                    InfoTile(title: "累计识别", value: "\(viewModel.state.stats?.totalJudged ?? 0) 条")
                }
            }
            .padding(18)
            .panelStyle()

            VStack(alignment: .leading, spacing: 10) {
                Text("最容易被骗的类目")
                    .font(.caption.weight(.black))
                    .foregroundStyle(AppTheme.muted)
                Text(viewModel.state.weakestCategoryLabel)
                    .font(.title2.weight(.black))
                    .foregroundStyle(.white)
                Text(viewModel.state.weakestCategoryTip)
                    .font(.body)
                    .lineSpacing(4)
                    .foregroundStyle(AppTheme.muted)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(18)
            .panelStyle()

            ShareLink(item: viewModel.state.shareText) {
                Label("分享成绩卡", systemImage: "square.and.arrow.up")
                    .font(.headline.weight(.black))
                    .frame(maxWidth: .infinity)
                    .frame(height: 52)
            }
            .buttonStyle(.borderedProminent)
            .tint(Color(red: 0.09, green: 0.31, blue: 0.39))
        }
        .padding(.top, 16)
    }
}


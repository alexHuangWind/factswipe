import Combine
import Foundation

struct StatsUiState: Equatable {
    var loading = true
    var stats: UserStats?
    var error: String?
    var accuracyLabel = "--"
    var weakestCategoryLabel = "暂无薄弱类目"
    var weakestCategoryTip = "完成几次有效判断后,这里会显示更适合你的训练建议。"
    var shareText = ""
}

@MainActor
final class StatsViewModel: ObservableObject {
    @Published private(set) var state = StatsUiState()

    private let service: FactSwipeServicing
    private let userStore: UserIdentifying

    init(service: FactSwipeServicing, userStore: UserIdentifying) {
        self.service = service
        self.userStore = userStore
    }

    func refresh() async {
        state.loading = true
        state.error = nil
        do {
            let stats = try await service.fetchStats(userId: userStore.userId)
            state = makeState(stats: stats)
        } catch {
            state.loading = false
            state.error = error.localizedDescription
        }
    }

    private func makeState(stats: UserStats) -> StatsUiState {
        let accuracy = stats.todayAccuracy.map { "\(Int(($0 * 100).rounded()))%" } ?? "--"
        let category = stats.weakestCategory
        return StatsUiState(
            loading: false,
            stats: stats,
            accuracyLabel: accuracy,
            weakestCategoryLabel: category?.label ?? "暂无薄弱类目",
            weakestCategoryTip: category?.tip ?? "完成几次有效判断后,这里会显示更适合你的训练建议。",
            shareText: "我在 FactSwipe 今日正确率 \(accuracy),连续打卡 \(stats.streak) 天,累计识别 \(stats.totalJudged) 条"
        )
    }
}


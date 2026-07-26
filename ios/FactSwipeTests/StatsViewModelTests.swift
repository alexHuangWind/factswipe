import XCTest

@MainActor
final class StatsViewModelTests: XCTestCase {
    func testRefreshAggregatesStatsDisplayState() async throws {
        let service = MockFactSwipeService()
        service.stats = UserStats(
            todayAccuracy: 0.625,
            streak: 5,
            totalJudged: 128,
            weakestCategory: .health
        )
        let viewModel = StatsViewModel(
            service: service,
            userStore: MockUserStore()
        )

        await viewModel.refresh()

        XCTAssertFalse(viewModel.state.loading)
        XCTAssertEqual(viewModel.state.accuracyLabel, "63%")
        XCTAssertEqual(viewModel.state.weakestCategoryLabel, "健康")
        XCTAssertTrue(viewModel.state.weakestCategoryTip.contains("健康结论"))
        XCTAssertEqual(
            viewModel.state.shareText,
            "我在 FactSwipe 今日正确率 63%,连续打卡 5 天,累计识别 128 条"
        )
    }
}

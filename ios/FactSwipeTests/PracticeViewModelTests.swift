import XCTest

@MainActor
final class PracticeViewModelTests: XCTestCase {
    func testSubmitDecisionShowsFeedbackAndNextAdvances() async throws {
        let service = MockFactSwipeService()
        service.cards = [makeCard(id: 7)]
        service.judgmentResult = JudgmentResult(
            correct: true,
            verdict: .real,
            evidence: "来源证实为真实事件",
            misleadingPoints: "标题容易引导",
            tip: "核对来源",
            sourceName: "Reuters",
            sourceUrl: "https://example.com"
        )
        var now = Date(timeIntervalSince1970: 100)
        let viewModel = PracticeViewModel(
            service: service,
            userStore: MockUserStore(),
            clock: { now }
        )

        await viewModel.loadCards()
        now = Date(timeIntervalSince1970: 104)
        await viewModel.submitDecision(.real)

        XCTAssertEqual(service.submitted?.cardId, 7)
        XCTAssertEqual(service.submitted?.guess, .real)
        XCTAssertEqual(service.submitted?.timeSpentMs, 4000)
        XCTAssertEqual(viewModel.state.attempted, 1)
        XCTAssertEqual(viewModel.state.correct, 1)
        XCTAssertEqual(viewModel.state.feedback?.result.verdict, .real)

        viewModel.nextCard()
        XCTAssertEqual(viewModel.state.activeIndex, 1)
        XCTAssertNil(viewModel.state.feedback)
        XCTAssertTrue(viewModel.state.completed)
    }
}

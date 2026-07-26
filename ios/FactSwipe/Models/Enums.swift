import Foundation

enum Guess: String, Codable, Equatable {
    case real
    case fake
    case skip
}

enum Verdict: String, Codable, Equatable {
    case real
    case fake
    case satire
    case misleading

    var label: String {
        switch self {
        case .real: "真实"
        case .fake: "虚假"
        case .satire: "讽刺内容"
        case .misleading: "误导性表述"
        }
    }
}

enum Category: String, Codable, Equatable, CaseIterable {
    case politics
    case tech
    case entertainment
    case finance
    case health
    case history
    case aiImage = "ai_image"
    case society
    case science

    var label: String {
        switch self {
        case .politics: "政治"
        case .tech: "科技"
        case .entertainment: "娱乐"
        case .finance: "财经"
        case .health: "健康"
        case .history: "历史"
        case .aiImage: "AI 图片"
        case .society: "社会"
        case .science: "科学"
        }
    }

    var tip: String {
        switch self {
        case .politics: "多核对原始出处与发布时间,避免被断章取义带偏。"
        case .tech: "留意夸张参数和概念包装,优先查官方公告或可信媒体。"
        case .entertainment: "警惕截图和二手爆料,确认是否有可追溯来源。"
        case .finance: "遇到收益、股价和监管消息,先找权威公告再判断。"
        case .health: "健康结论要看机构来源和研究范围,别只看标题。"
        case .history: "历史内容常混用年代和人物,先核对时间线。"
        case .aiImage: "重点检查光影、文字、手部细节和来源说明。"
        case .society: "社会事件先确认地点、时间和发布者,避免旧闻新传。"
        case .science: "科学发现要看研究机构、样本和是否已被独立报道。"
        }
    }
}


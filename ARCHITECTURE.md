# FactSwipe(代号)— 架构文档

> 每天 3 分钟,练会识别真假新闻。
> 游戏化真假新闻训练:滑动卡片判断真假 → 即时反馈学习 → 每日榜单。

本文档是所有施工任务的总则。任何实现与本文档冲突时,以本文档为准;需要变更先改文档。

## 1. MVP 范围(第一版,Web)

- 每天 20 张卡片,卡片堆叠滑动:左滑=假,右滑=真,上滑=跳过
- 答题后立即反馈弹窗:正确答案、迷惑点、识别技巧、可信来源链接
- 反馈弹窗内 👍值得练习 / 👎不值得 按钮
- 今日最迷惑 Top 10 榜单
- 匿名用户统计:每日正确率、连续打卡、累计识别数
- /admin 密码保护的内容审核后台(人工审核,draft → reviewed → published)
- 采集 Agent 仅产出 draft,绝不自动发布

明确不做(MVP 之后):登录体系、段位勋章、好友排行、推荐模型、广告、移动端原生 App。

## 2. 技术栈

| 层 | 选型 | 理由 |
|---|---|---|
| 框架 | Next.js 15 (App Router) + TypeScript | 前后端一体,API Routes 够用,后续可部署 Vercel/自托管 |
| 样式 | Tailwind CSS | 快速出移动优先的 UI |
| 手势/动画 | framer-motion | 卡片拖拽滑动成熟方案 |
| 数据库 | SQLite + Drizzle ORM | MVP 零运维;Drizzle 保证日后平滑迁 Postgres/Turso |
| 用户标识 | localStorage UUID(匿名) | 零注册摩擦;日后可绑定正式账号 |
| 包管理 | npm | 默认即可 |

## 3. 目录结构

```
factswipe/
  src/
    app/
      page.tsx              # 卡片流主页
      leaderboard/page.tsx  # 今日 Top 10
      stats/page.tsx        # 我的统计
      admin/                # 审核后台(密码保护)
      api/
        cards/today/route.ts    # GET 今日卡片
        judgments/route.ts      # POST 判断结果
        feedback/route.ts       # POST 👍/👎
        leaderboard/route.ts    # GET 榜单
        admin/...               # 后台 CRUD
    components/             # CardStack, FeedbackModal, ...
    db/
      schema.ts             # Drizzle schema(唯一数据模型来源)
      index.ts              # 连接
      seed.ts               # 种子数据
    lib/                    # 工具、训练价值分计算
  drizzle/                  # 迁移文件
  data/factswipe.db         # SQLite(gitignore)
  scripts/collect.ts        # M4 采集 agent(只产 draft)
```

## 4. 数据模型(核心契约)

### cards
- `id` (pk), `title`, `summary`, `imageUrl`, `imageCredit`
- `verdict`: `'real' | 'fake' | 'satire' | 'misleading'`
- `category`: `'politics' | 'tech' | 'entertainment' | 'finance' | 'health' | 'history' | 'ai_image' | 'society' | 'science'`
- `difficulty`: 1–5
- `sourceName`, `sourceUrl`(可信来源,答题后展示,**必填**)
- `evidence`(证据说明), `misleadingPoints`(迷惑点), `tip`(识别技巧)
- `status`: `'draft' | 'reviewed' | 'published'`(只有 published 进卡片流)
- `sensitive`: boolean(政治/健康/金融/战争 = true,后台强提醒)
- `publishDate`(YYYY-MM-DD,决定属于哪天的卡组), `createdAt`

### judgments
- `id`, `userId`(匿名 UUID), `cardId`
- `guess`: `'real' | 'fake' | 'skip'`
- `correct`: boolean | null(skip 为 null)。**判定规则**:用户做二元判断 —— `guess='real'` 仅当 `verdict='real'` 为对;`guess='fake'` 在 verdict 为 `fake/satire/misleading` 任一时均为对(三者都属"不可信内容",细分类型在反馈弹窗中教学)
- `timeSpentMs`, `viewedExplanation`: boolean, `createdAt`
- 唯一约束 `(userId, cardId)`

### cardFeedback
- `id`, `userId`, `cardId`, `valuable`: boolean, `createdAt`
- 唯一约束 `(userId, cardId)`

### 训练价值分(榜单排序,lib/score.ts)
```
score = errorRate * 0.45 + valuableRate * 0.35 + completionRate * 0.10 + freshness * 0.10
```
- errorRate = 答错数 / 有效作答数(skip 不计)
- valuableRate = 👍 / (👍+👎),无反馈记 0.5
- completionRate = 有效作答数 / (有效作答数 + skip 数)
- freshness = max(0, 1 - 距发布天数/7)

## 5. API 契约

- `GET /api/cards/today` → `{ cards: Card[] }`(当日 published 卡片,≤20,**不含 verdict/evidence 等答案字段**;答案在判断后由 POST /api/judgments 的响应返回,防止前端泄题)
- `POST /api/judgments` body `{ userId, cardId, guess, timeSpentMs }` → `{ correct, verdict, evidence, misleadingPoints, tip, sourceName, sourceUrl }`
- `POST /api/feedback` body `{ userId, cardId, valuable }` → `{ ok }`
- `GET /api/leaderboard?date=YYYY-MM-DD` → `{ entries: { card, score, errorRate, attempts }[] }`(Top 10)
- `GET /api/stats?userId=` → `{ todayAccuracy, streak, totalJudged, weakestCategory }`

## 6. 内容安全红线(不可妥协)

1. 所有 fake/satire/misleading 卡片必须注明已证伪来源或明确讽刺来源(sourceUrl 必填)。
2. 不发布未经人工审核的内容 —— 只有 `status='published'` 进入卡片流,采集脚本只能写 `draft`。
3. 答题后必须展示可信来源。
4. AI 生成的背景图必须标注"训练插图,非新闻证据"(imageCredit 字段)。
5. `sensitive=true` 的卡片在后台用醒目样式提示需更严格审核。
6. 种子/演示数据一律使用虚构示例并明确标注,不得包含可能被当真传播的内容。

## 7. 智能体流水线(M4/M5)

每日内容生产管线,命令 `npm run agents:daily`,四个阶段串行,任何阶段失败不影响已有数据:

```
collect → verify → illustrate → ingest(draft)
```

### 7.1 采集 Agent(scripts/agents/collect.ts)
- 数据源(RSS/Atom,无需 API key):
  - 真实新闻:BBC 中文、Reuters 等主流媒体公开 feed
  - 已证伪谣言:Snopes、PolitiFact 等事实核查机构 feed(自带核查结论)
  - 讽刺新闻:The Onion 等明确自我标注的讽刺源
- 拉取后调用 LLM(见 7.5)把原始条目改写成中文卡片草稿:标题、摘要、verdict 候选、category、difficulty、misleadingPoints、tip、evidence;sourceUrl 一律指向原文/核查文章。
- 英文源条目由 LLM 翻译改写;保留原文链接作为可信来源。

### 7.2 核查 Agent(scripts/agents/verify.ts)
两层校验,任一不过即丢弃或降级:
1. **规则层**:必填字段齐全;sourceUrl 域名在信任清单内(事实核查机构/主流媒体/已知讽刺源);verdict 与来源类型一致(来自 Snopes 判 false 的条目不允许标 real;来自 Onion 的必须是 satire)。
2. **LLM 层**:复核标签是否与证据自洽、文案是否可能被误当真实传播、是否涉敏(politics/health/finance/war → sensitive=true),输出 0-1 置信度;< 0.7 丢弃。
- 核查结论写入卡片 `agentNote` 字段供人工审核参考。

### 7.3 配图 Agent(scripts/agents/illustrate.ts)
- 本地生成编辑/拼贴风格 SVG 插画(按 category 配色与图形母题 + 标题关键词),存 public/illustrations/,imageUrl 指向该文件。
- imageCredit 固定为「训练插图,非新闻证据」。
- 刻意不做写实图像,杜绝"伪造新闻现场证据"风险。

### 7.4 入库(scripts/agents/ingest.ts)
- 全部写入 `status='draft'`,publishDate 设为次日。**流水线无权产出 published 内容**(红线 #2)。
- 跑完输出报告:采集 N → 核查通过 M → 入库 M,等待 /admin 人工审核发布。

### 7.5 LLM 推理通道
- 通过本机 Codex CLI:`codex exec --sandbox read-only --ephemeral -o <file> --output-schema <schema>`,复用桌面版登录态,无需额外 API key。
- 失败重试 2 次,仍失败则该条目跳过并计入报告。

### 7.6 调度(M5)
- launchd 用户级定时任务(~/Library/LaunchAgents/com.factswipe.agents.plist)每日 07:00 运行 agents:daily,日志写 data/agents-YYYY-MM-DD.log。

## 8. 施工流程

- 架构/规格/审查:Claude(本会话)。施工:Codex(`codex exec`)。
- 每个任务 = 一次 codex exec,任务规格里写明:目标、改哪些文件、验收标准。
- 每次施工后:`git diff` 审查 + `npm run build` + 必要的手动验证,通过才 commit。
- Commit 信息格式:`M<n>: <做了什么>`。

# FactSwipe

**3 minutes a day to learn to spot fake news.** A gamified media-literacy trainer:
swipe cards left (fake) or right (real), get instant feedback explaining the tells,
and build a daily streak.

## Stack
- **Next.js 15** (App Router) + TypeScript + Tailwind CSS + framer-motion
- **Cloudflare Workers + D1** via [OpenNext](https://opennext.js.org/cloudflare)
- **Drizzle ORM** (SQLite / D1)
- A content pipeline that turns public RSS feeds (news / fact-check / satire) into
  training cards: `collect → verify → illustrate → ingest` (drafts only; human review
  before publish). See [ARCHITECTURE.md](ARCHITECTURE.md).

## Getting started
```bash
npm install
cp .env.example .env.local     # set ADMIN_PASSWORD (and CHALLENGE_SECRET for share links)
npm run db:push                # create the local SQLite schema
npm run db:seed                # optional demo data
npm run dev
```

### Deploy (Cloudflare)
Set your own D1 `database_id` in `wrangler.jsonc`, then:
```bash
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put CHALLENGE_SECRET
npm run cf:deploy
```

## Notes
- The `/admin` review backend is password-protected via `ADMIN_PASSWORD`.
- Card illustrations and the content database are **not** included (they are generated);
  the app falls back to placeholder art until you run the image pipeline.
- The content pipeline shells out to an external LLM/image tool; adapt `scripts/agents/lib`
  to your own provider.

## License
MIT — see [LICENSE](LICENSE).

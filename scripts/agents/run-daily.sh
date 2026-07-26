#!/bin/zsh
# FactSwipe 内容流水线(launchd 入口,每 6 小时一次)
# 完整链路: collect → verify → illustrate(生成 webp 图) → ingest → promote → sync(推线上 D1)
# 然后 cf:build + cf:deploy 把新生成的图片文件真正部署上线。
# 采集阶段已做"先查库去重",只对新出现的新闻调用 LLM,所以频繁跑也不浪费。
# 日志: data/agents-YYYY-MM-DD.log
# launchd runs with a minimal PATH; prepend your Node install (e.g. nvm's bin) if needed.
export PATH="/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
PROJECT="$(cd "$(dirname "$0")/../.." && pwd)"
LOG="$PROJECT/data/agents-$(date +%F).log"
cd "$PROJECT" || exit 1
{
  echo "===== FactSwipe agents:cycle $(date '+%F %T') ====="
  npm run agents:cycle
  CYCLE_RC=$?
  echo "===== cycle 退出码 $CYCLE_RC ====="
  # 只有 cycle 成功才部署,避免把半成品推上线
  if [ "$CYCLE_RC" -eq 0 ]; then
    echo "----- deploy $(date '+%T') -----"
    npm run cf:build && npm run cf:deploy
    echo "----- deploy 退出码 $? -----"
  fi
} >> "$LOG" 2>&1

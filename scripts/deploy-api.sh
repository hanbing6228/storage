#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

echo "=== 大后方 Storage API · Vercel 部署 ==="

npm run sync

if ! command -v npx &>/dev/null; then
  echo "需要 Node.js / npx"
  exit 1
fi

echo ""
echo "1. 部署到生产环境"
DEPLOY_OUT=$(npx vercel --prod --yes 2>&1 | tee /dev/stderr)
DEPLOY_URL=$(echo "$DEPLOY_OUT" | grep -oE 'https://[a-zA-Z0-9.-]+\.vercel\.app' | tail -1)

if [ -z "$DEPLOY_URL" ]; then
  echo "部署完成。请在 Vercel 控制台复制 Production URL。"
  exit 0
fi

echo ""
echo "2. 写入 config.local.js"
cat > config.local.js <<EOF
window.STORAGE_API = '${DEPLOY_URL}';
EOF

echo "   API URL: ${DEPLOY_URL}"
echo ""
echo "3. 同步到 iOS"
npm run cap:sync

echo ""
echo "=== 完成 ==="
echo "健康检查:"
echo "  curl '${DEPLOY_URL}/api/health?probe=1'"
echo ""
echo "若 AI 未配置，在 Vercel 项目设置 GEMINI_API_KEY 后 Redeploy"

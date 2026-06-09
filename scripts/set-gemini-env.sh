#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

KEY="${GEMINI_API_KEY:-}"
if [ -z "$KEY" ]; then
  echo "用法: GEMINI_API_KEY=你的密钥 bash scripts/set-gemini-env.sh"
  echo "密钥与 inner-shelter-ios 项目相同，可在 https://aistudio.google.com/apikey 查看"
  exit 1
fi

for env in production preview development; do
  npx vercel env rm GEMINI_API_KEY "$env" --yes 2>/dev/null || true
  npx vercel env add GEMINI_API_KEY "$env" --value "$KEY" --sensitive --yes
done

echo "已写入 GEMINI_API_KEY（production / preview / development）"
echo "重新部署: npx vercel --prod --yes"
echo "验证: curl 'https://storage-kohl.vercel.app/api/health?probe=1'"

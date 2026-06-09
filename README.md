# 大后方 · Storage iOS

**Object Anchors**（物品锚点 / 视线永存）+ **Impulse Guard**（理智消费 / 冷冻仓）— 原生 iOS 应用，基于 Capacitor 封装。

GitHub: [hanbing6228/storage](https://github.com/hanbing6228/storage)

## 功能概览

| 模块 | 能力 |
|------|------|
| 视线永存 | 空间 / 容器 / 物品存档、过期 & PAO 追踪、置信度、透视眼 Widget |
| 扫码归档 | 拍照 AI 识别、QR/NFC 容器绑定（模拟 + 扩展位） |
| 理智消费 | 24h 冷冻仓、大后方雷达对撞、工时换算、正念呼吸 |
| 积分商店 | 拦截冲动获得 PTS，兑换无罪恶感奖励 |

数据默认保存在设备 `localStorage`，无需账号即可离线使用。

## 快速开始

### 前置

- macOS + Xcode 15+
- Node.js 20+
- Apple Developer 账号（真机 / 上架）

### 安装 & 运行

```bash
cd storage-ios
npm install
npm run sync
npx cap add ios    # 仅首次
npm run ios        # sync + 打开 Xcode
```

在 Xcode 中：选择 Team → Bundle ID（默认 `com.rearbase.storage`）→ Run。

### 可选：部署 AI 识别 API

未配置 API 时，拍照识别会进入「待确认」演示模式。配置后走远程视觉模型：

```bash
npx vercel --prod
# 环境变量：OPENAI_API_KEY 或 GEMINI_API_KEY
cp config.example.js config.local.js
# 编辑：window.STORAGE_API = 'https://your-api.vercel.app';
npm run sync
```

## 项目结构

```
storage-ios/
├── web/              # 应用源码（编辑这里）
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── www/              # 构建输出（gitignore，由 sync 生成）
├── ios/              # Xcode 工程（cap add ios 后）
├── api/identify.ts   # Vercel 视觉识别端点
└── scripts/sync-www.mjs
```

## 推送到 GitHub

```bash
cd storage-ios
git init
git remote add origin git@github.com:hanbing6228/storage.git
git add .
git commit -m "Initial commit: 大后方 iOS app"
git push -u origin main
```

## 技术栈

- Capacitor 8 + WKWebView
- 纯 HTML/CSS/JS（无 React）
- 可选 Vercel Serverless + OpenAI / Gemini 视觉 API

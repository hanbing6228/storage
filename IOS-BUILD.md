# 大后方 · iOS 构建指南

## 运行

```bash
npm install
npm run ios
```

Xcode → 选择 Team → Run（模拟器或真机）。

## Bundle ID

默认：`com.rearbase.storage`

## 权限

已在 `Info.plist` 配置相机 / 相册说明，用于拍照存档与 AI 识别。

## 上架前检查

- [ ] 替换 App Icon（`npm run assets`，需 `resources/icon.png` 1024×1024）
- [ ] 配置 AI API（可选，`config.local.js` + Vercel）
- [ ] 隐私政策 URL（若上架 App Store）

# BAND·ON 小程序 — Phase 1 Batch 4 打卡音频（选文件）设计规格

**日期：** 2026-07-20  
**状态：** 已批准（方案 B：选已有音频上传，不做现场录音）  
**分支：** `feat/wechat-miniprogram-demo`  
**前置：** Batch 1–3 + Rock UI / 账户设置已交付

## 目标

练习打卡可附带 **可选** 音频文件（从本机/相册选 `.mp3` / `.wav`），与网页 multipart 打卡对齐；月历日详情可回放。

## 范围

**做：**
- 练习页：选音频、清除、提交时有文件走 `wx.uploadFile` multipart
- 无文件时保持现有 JSON `POST /practices`
- 月历选中日记录展示可播放音频（`audioUrl` → `API_BASE_URL` 拼接）
- `utils` 增加 upload 辅助（Bearer + `X-Practice-Timezone`）

**不做：**
- 现场录音（`RecorderManager`）
- 今日队友列表内播放
- 后端改动（multipart 已支持）
- 节拍器 / 调音器（Batch 5）
- 社区 / 推歌

## API（已有）

```
POST /practices
Authorization: Bearer <token>
X-Practice-Timezone: Asia/Shanghai
Content-Type: multipart/form-data

bandId, durationMinutes, note?, audio? (.mp3|.wav, ≤10MB)
```

响应含 `practice.audioUrl`（如 `/uploads/….mp3`）。  
`GET /practices?bandId=&month=`、`GET /practices/today` 成员/记录可带 `audioUrl`。

## UI

「今日打卡」表单顺序：时长 → 备注 → **选择音频（可选）** → 提交。  
选中后显示文件名 +「清除」；提交中禁用重复点。

月历详情：有 `audioUrl` 时提供播放控件（`InnerAudioContext` 或可播组件）。

## 验收

1. 不选音频：JSON 打卡仍成功  
2. 选 `.mp3`/`.wav`：multipart 成功，日历当天可见并可播  
3. 非法扩展名或过大：明确失败提示  
4. 当日已打卡 409 行为不变  
5. 无后端变更；后端现有测试仍通过  

## 实现提示

- `wx.chooseMessageFile` 或 `wx.chooseMedia`（按基础库能力选能拿到本地路径的 API）  
- 扩展名校验与后端一致：仅 `.mp3` / `.wav`  
- 播放 URL：`${API_BASE_URL}${audioUrl}`

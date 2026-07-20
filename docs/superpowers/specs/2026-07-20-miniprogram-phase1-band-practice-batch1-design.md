# BAND·ON 小程序 — Phase 1 乐队+打卡（Batch 1）设计规格

**日期：** 2026-07-20  
**状态：** 待用户确认后进入实现计划  
**分支：** `feat/wechat-miniprogram-demo`（暂不合并 main）  
**前置：** 小程序 demo 已验收（登录 → 乐队列表）；设计见 `2026-07-17-wechat-miniprogram-demo-design.md`

---

## 1. 目标

在现有原生小程序上，对齐 Web **Phase 1** 的「乐队 + 打卡」核心闭环（功能优先，**视觉后置**）。

**最终目标（B）：** 接近网页 Phase 1 全集（问卷、月历、音频、节拍器/调音器等），**分批交付**。  
**本 spec 仅覆盖 Batch 1（核心闭环 A）。**

**Batch 1 成功标准：**

1. 可在小程序内创建乐队、用邀请码加入。  
2. 乐队详情展示队名、成员、邀请码（可复制），可跳转打卡。  
3. 练习 Tab 可对选中乐队提交今日打卡（时长 + 备注），看到今日团队状态与简单个人统计。  
4. 重复打卡得到明确 409 提示。

---

## 2. 非目标（Batch 1）

| 不做 | 何时做 |
|------|--------|
| Rock 深色主题 / 字体精修 / 对标网页外貌 | 功能齐后再做 |
| 成员问卷、编辑队名/风格、退出乐队 | 后续 batch |
| 打卡音频、月历 | 后续 batch |
| 节拍器 / 调音器 | 后续 batch |
| 歌单、社区真 API、通知 | 不在 Phase 1 本线 |
| 微信一键登录、正式发布 | 不变 |

---

## 3. 路线图（B 分批）

| Batch | 内容 |
|-------|------|
| **1（本 spec）** | 详情、创建/加入、邀请码复制、打卡 JSON、今日团队、stats |
| 2 | 成员问卷（按乐队） |
| 3 | 月历 + 编辑/退出乐队 |
| 4 | 打卡音频（multipart） |
| 5 | 节拍器 / 调音器 |
| 视觉 | 统一对标网页移动端外观 |

---

## 4. 信息架构

底部 Tab 不变：`乐队 | 练习 | 社区 | 我的`。

| 页面 | 路径（建议） | Batch 1 |
|------|--------------|---------|
| 乐队列表 | `pages/bands/index` | 入口：创建、加入；点击进详情 |
| 乐队详情 | `pages/bands/detail` | 队名、成员、邀请码复制、去打卡 |
| 创建乐队 | `pages/bands/create` | `name`；`stylePreferences` 可空数组 |
| 加入乐队 | `pages/bands/join` | `inviteCode` |
| 练习 | `pages/practice/index` | 选乐队、表单、今日、统计 |
| 社区 / 我的 | 现有 | 不改行为 |

**当前乐队：** `wx.setStorageSync('currentBandId', id)`；详情进入或练习页切换时更新。练习页默认读该值。

---

## 5. 用户流程

```
登录
 → 乐队列表
    → 创建 / 加入
    → 点乐队 → 详情（复制邀请码 / 去打卡）
 → 练习 Tab（带 currentBandId）
    → 填写时长、备注 → 提交
    → 刷新今日成员状态 + personal stats
```

---

## 6. API

### 6.1 复用

| 能力 | 方法 |
|------|------|
| 列表 | `GET /bands/me` |
| 详情 | `GET /bands/:id` |
| 创建 | `POST /bands` `{ name, stylePreferences? }` |
| 加入 | `POST /bands/join` `{ inviteCode }` |
| 今日 | `GET /practices/today?bandId=` |
| 统计 | `GET /practices/stats?bandId=` |

所有需鉴权请求继续带 `Authorization: Bearer <token>`。

### 6.2 后端改动

**`POST /practices`：**

- 若 `Content-Type` 为 `application/json`：解析 `{ bandId, durationMinutes, note? }`，无音频，走现有 `createPractice`。  
- 否则保持现有 **multipart**（网页与后续音频 batch）。  

请求头建议：`X-Practice-Timezone: Asia/Shanghai`（JSON 与 multipart 均支持；沿用现有 `readPracticeTimezoneHeader`）。

不新增业务表；不改 Prisma schema。

---

## 7. 错误处理

| 情况 | UI |
|------|-----|
| 400 | 展示后端 `error.message` |
| 409 重复打卡 | 「今天已经打过卡了」（或后端原文） |
| 403 | 「你不在这个乐队」或后端原文 |
| 邀请码无效 | 后端原文 |
| 网络失败 | 现有「连不上服务器…」文案（含 API 基址提示） |

---

## 8. 模块划分（小程序）

| 模块 | 职责 |
|------|------|
| `utils/request.js` | 已有；JSON POST 足够 |
| `utils/band.js`（可选） | `get/setCurrentBandId` |
| `pages/bands/index` | 列表 + 跳转创建/加入/详情 |
| `pages/bands/detail` | 详情 UI |
| `pages/bands/create` / `join` | 表单 |
| `pages/practice/index` | 打卡主界面 |

外观：沿用现有浅色壳，**不**引入 Rock 主题变量。

---

## 9. 测试

| 类型 | 内容 |
|------|------|
| 后端 | JSON `POST /practices` 成功；无 `bandId`/时长 → 400；同日二次 → 409；multipart 回归仍通过 |
| 手工 | 创建 → 加入 → 详情复制码 → 打卡 → 今日/统计；重复打卡提示 |

---

## 10. 约束

- 继续在 worktree / 分支 `feat/wechat-miniprogram-demo` 开发；用户选择暂不合并 main。  
- API 基址保持本机（`127.0.0.1` 或局域网 IP）；开发者工具不校验合法域名。  
- 功能优先于视觉。

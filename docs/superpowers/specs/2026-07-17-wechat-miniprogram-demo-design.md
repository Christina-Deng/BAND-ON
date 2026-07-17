# BAND·ON — 微信小程序 Demo 设计规格

**日期：** 2026-07-17  
**状态：** 已批准；实现计划见 `docs/superpowers/plans/2026-07-17-wechat-miniprogram-demo.md`  
**前置：** Web Phase 1–3 已交付；本 spec 仅覆盖「不发布」的原生小程序 demo  
**AppID：** `wx7605763c0d34d4eb`（个人主体，开发者工具预览用）

---

## 1. 目标

在现有 Fastify + PostgreSQL 后端上，新增 **原生微信小程序** 客户端，用于 mentor / 本地演示：

1. 能在微信开发者工具（及真机预览）打开，**不提交审核、不公开发布**。
2. **真链路：** 邮箱密码登录 → 「我的乐队」列表，与本机 Web 使用同一账号、同一数据库。
3. **壳子齐全：** 底部多 Tab，练习 / 社区等入口可点开，多数为占位或 mock。

**成功标准：**

- 开发者工具中：登录成功后看到与本地 Web 一致的乐队列表（或合法空状态）。
- Token 失效或未登录时回到登录页。
- 不依赖微信合法域名配置（本地勾选「不校验合法域名」）。

---

## 2. 非目标（本 demo 不做）

| 不做 | 原因 |
|------|------|
| 正式审核 / 发布 / 体验版必传 | 本周只要本地 / 真机预览 |
| 微信 `wx.login` / 手机号登录 | demo 用邮箱密码即可 |
| 小程序内注册、创建/加入乐队 | 账号与乐队先在 Web 准备 |
| 真打卡写接口、真发帖、音频上传 | 壳 / mock 即可 |
| 节拍器、调音器、器材商城 | Web 已有；小程序后置 |
| Taro / uni-app | 已选定原生，减少工具链 |
| 对接线上 Railway | 本 demo 先连 `localhost:3000`；上线联调另开任务 |

---

## 3. 技术选型（已定）

| 项 | 选择 |
|----|------|
| 框架 | **原生微信小程序**（WXML / WXSS / JS） |
| 代码位置 | 本仓库 `miniprogram/` |
| 后端 | 现有 `backend/`，补 Bearer 鉴权 |
| API 基址 | `http://localhost:3000` |
| 真链路 | 登录 → `GET /bands/me` |

---

## 4. 架构

```
bandmate/
├── frontend/       # 现有 Web（cookie 鉴权不变）
├── backend/        # 现有 API + Bearer 兼容
├── miniprogram/    # 新建原生小程序
└── docs/
```

```mermaid
flowchart LR
  subgraph MP["微信开发者工具 / 真机"]
    Login[登录页]
    Bands[乐队 Tab]
    Other[练习 / 社区 / 我的]
  end
  subgraph API["localhost:3000"]
    Auth["POST /auth/login\n返回 user + token"]
    Me["GET /auth/me"]
    BandsMe["GET /bands/me"]
  end
  Login -->|Bearer 存 storage| Auth
  Bands -->|Authorization Bearer| BandsMe
  Other -->|占位或 mock| Other
```

**鉴权约定：**

| 客户端 | 方式 |
|--------|------|
| Web | 继续 httpOnly cookie `token` |
| 小程序 | 登录响应 body 中的 `token` → `wx.setStorageSync`；请求头 `Authorization: Bearer <token>` |

后端 `authenticate`：先读 cookie，再读 Bearer；二者任一有效即可。

---

## 5. 信息架构与页面

### 5.1 底部 Tab

| Tab | 路径（建议） | 本周范围 |
|-----|--------------|----------|
| 乐队 | `/pages/bands/index` | **真接口** `GET /bands/me` |
| 练习 | `/pages/practice/index` | 占位文案 |
| 社区 | `/pages/community/index` | **mock**：写死 2～3 条假帖（不调 API） |
| 我的 | `/pages/me/index` | 显示昵称（`GET /auth/me`）；退出清 token |

### 5.2 其它页

| 页面 | 路径 | 行为 |
|------|------|------|
| 登录 | `/pages/login/index` | 邮箱 + 密码 → `POST /auth/login` |
| 乐队详情（可选） | `/pages/bands/detail` | 只读队名等；无则首版可省略 |

### 5.3 启动流程

1. `app.onLaunch`：读本地 token。  
2. 无 token → 登录页。  
3. 有 token → 先进「乐队」Tab；若首个需鉴权请求 401 → 清 token → 登录页。

---

## 6. 后端改动

| 改动 | 说明 |
|------|------|
| `middleware/authenticate.ts` | cookie 优先，否则解析 `Authorization: Bearer` |
| `POST /auth/login` | 响应改为 `{ user, token }`（仍 `setCookie`，Web 不受影响） |
| 业务路由 | **不新增**；复用 `/auth/me`、`/bands/me` |

登录 body 增加 `token` 对现有 Web 安全：前端若忽略多余字段即可；实现时确认 Web 登录解析仍正常。

---

## 7. 小程序模块划分

| 模块 | 职责 |
|------|------|
| `app.js` / `app.json` | 全局、TabBar、页面注册 |
| `utils/request.js` | 封装 `wx.request`：基址、Bearer、401 跳转 |
| `utils/auth.js` | token 读写 / 清除 |
| `pages/login` | 表单与登录调用 |
| `pages/bands` | 列表渲染与空状态 |
| `pages/practice` | 占位文案 |
| `pages/community` | 本地 mock 假帖列表 |
| `pages/me` | 昵称 + 退出 |
| `project.config.json` | AppID、本地设置说明 |

配置项：`API_BASE_URL` 默认 `http://localhost:3000`（集中一处，便于日后改 Railway）。

---

## 8. 错误处理

| 情况 | 表现 |
|------|------|
| 登录校验失败 | toast / 文案展示后端 `error.message` |
| 401 | 清 token，跳转登录 |
| 网络失败 / 后端未启动 | 「连不上服务器，请先启动 backend」 |
| 乐队列表为空 | 「还没有乐队，请先在网页创建或加入」 |

---

## 9. 本地联调清单（实现后验收）

1. `docker compose up -d` + `backend` `npm run dev`。  
2. 微信开发者工具打开 `miniprogram/`，填入 AppID，勾选 **不校验合法域名**。  
3. 用本地已有账号登录 → 乐队列表与 Web 一致。  
4. 退出登录后再进需重新登录。  
5. 练习 / 社区 Tab 可进入，不崩溃。

---

## 10. 测试

| 类型 | 内容 |
|------|------|
| 后端单测 | Bearer 可通过 `authenticate`；无 cookie 仅 Bearer 时 `/auth/me` 成功；无效 Bearer → 401 |
| 手工 | 开发者工具走完 §9 |

---

## 11. 后续（不在本 spec）

- 切到 Railway + 微信后台配置 request 合法域名  
- 练习打卡、社区读写、推荐 / 排练计划  
- 可选：迁移 Taro 以复用更多 Web 逻辑  
- 微信登录、订阅消息、正式发布

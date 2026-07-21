# BAND·ON 小程序 — 社区 Batch B（列表 + 详情 + 发帖）设计规格

**日期：** 2026-07-21  
**状态：** 已批准（方案 B）  
**分支：** `feat/wechat-miniprogram-demo`

## 目标

社区 Tab 接真实 API：浏览帖子、看详情、发帖；Rock 暗色对齐现有小程序。

## 范围

**做：**
- 列表 `GET /community/posts`（类型筛选、默认 upcoming）
- 详情 `GET /community/posts/:id`（只读）
- 发帖 `POST /community/posts`（类型、标题、正文；可选 eventAt/location/budgetNote）

**不做：** 报名/取消、删帖、我的帖子、器材页

## 页面

| 路径 | 作用 |
|------|------|
| `pages/community/index` | 列表 + 进详情/发帖 |
| `pages/community-detail/index` | 详情 |
| `pages/community-new/index` | 发帖 |

## 验收

1. 登录后社区 Tab 显示真帖（或合法空）  
2. 类型筛选可用  
3. 可发帖并在列表/详情看到  
4. 未登录进社区 → 登录页  

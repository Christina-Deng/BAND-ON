# BAND·ON 微信小程序 Demo（不发布）

原生小程序，对接本机后端 `http://127.0.0.1:3000`（开发者工具里比 `localhost` 更稳）。

## 前置

1. PostgreSQL + backend：`docker compose up -d`，然后 `cd backend && npm run dev`
2. 已安装微信开发者工具，使用 AppID `wx7605763c0d34d4eb`
3. 网页侧先注册账号并创建/加入乐队（小程序不提供注册/建队）

## 打开项目

1. 微信开发者工具 → 导入项目 → 目录选本仓库 `miniprogram/`
2. AppID 填 `wx7605763c0d34d4eb`
3. 详情 → 本地设置 → 勾选 **不校验合法域名、web-view（业务域名）、TLS 版本以及 HTTPS 证书**

## 验收

1. 登录（与网页同一邮箱密码）→ 「乐队」列表与本地 Web 一致（或空状态文案）
2. 「我的」显示昵称；退出后需重新登录
3. 「练习」占位、「社区」三条假数据可打开

设计规格：`docs/superpowers/specs/2026-07-17-wechat-miniprogram-demo-design.md`

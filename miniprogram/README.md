# BAND·ON 微信小程序（不发布）

原生小程序，对接本机后端 `http://127.0.0.1:3000`（开发者工具里比 `localhost` 更稳；若连不上可改 `utils/config.js` 为局域网 IP）。

## 前置

1. 在仓库根目录：`docker compose up -d`
2. **保持终端开着**运行后端（worktree 路径）：

```bash
cd /Users/christinadeng/Projects/bandmate/.worktrees/wechat-miniprogram-demo/backend
npm run dev
```

先确认：`curl http://127.0.0.1:3000/health` → `{"ok":true}`

3. 微信开发者工具，AppID `wx7605763c0d34d4eb`
4. 导入目录：本 worktree 下的 `miniprogram/`（须含 `.worktrees/wechat-miniprogram-demo`）

## 打开项目

1. 导入上述 `miniprogram/` 目录  
2. 详情 → 本地设置 → 勾选 **不校验合法域名…**  
3. 点 **编译**

## 验收 — Demo（登录）

1. 登录（网页同一邮箱密码）→ 「乐队」列表  
2. 「我的」昵称；退出后需重新登录  
3. 「社区」三条假数据可打开  

## 验收 — Batch 1（乐队 + 打卡）

1. 「乐队」→ **创建乐队** → 进详情，能看到邀请码，可复制  
2. （可选）另一账号 **加入** 该邀请码  
3. 详情点 **去打卡**，或切到「练习」Tab  
4. 选乐队，填时长（如 30）与备注 → 提交成功  
5. 看到「今日队友」与 streak / 本周分钟  
6. 同日再提交 → 提示已打卡（英文原文也可）  

## 验收 — Batch 2（成员问卷）

1. 进入某乐队详情 → **完善我的资料**  
2. 选乐器、年限、风格、技能勾选 → 保存，提示等级  
3. 详情「我的资料」显示乐器与等级；成员列表显示中文乐器 + Lv  
4. 再点 **编辑我的资料** 可回填修改  

## 验收 — Batch 3（月历 + 编辑/退出）

1. 「练习」页看到月历；有打卡的日子底色更深；点某日看记录  
2. 乐队详情 → **编辑队名与风格** → 保存后名称更新  
3. **退出乐队** → 确认后回列表（最后一人会解散）  

设计规格：`docs/superpowers/specs/2026-07-20-miniprogram-phase1-batch3-calendar-band-edit-design.md`

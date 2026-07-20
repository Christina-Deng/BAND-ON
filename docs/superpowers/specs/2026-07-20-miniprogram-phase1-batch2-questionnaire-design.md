# BAND·ON 小程序 — Phase 1 Batch 2 成员问卷 设计规格

**日期：** 2026-07-20  
**状态：** 已批准（方案 1，完整对齐网页问卷）  
**分支：** `feat/wechat-miniprogram-demo`  
**前置：** Batch 1（乐队+打卡）已验收

## 目标

小程序内可对**当前乐队**完善/编辑成员资料问卷，与网页 Phase 1 字段对齐；详情页展示乐器与 skill 等级。

## 范围

**做：**
- 问卷页：乐器、演奏年限、风格多选、乐器技能勾选（题目随乐器切换，中文）
- `PUT /bands/:id/members/me` 提交；回填已有资料
- 乐队详情：入口「完善/编辑我的资料」；成员列表显示中文乐器 + 等级

**不做：** 视觉换皮、退出乐队、月历、音频、节拍器

## 页面

| 路径 | 作用 |
|------|------|
| `pages/band-profile/index` | 问卷表单（`?bandId=`） |
| `pages/band-detail/index` | 增加资料入口与成员展示 |

## API

复用 `PUT /bands/:id/members/me`：`{ instrument, questionnaireAnswers: { playingExperience, stylePreferences, instrumentSkills } }`  
读资料：`GET /bands/:id` + `GET /auth/me` 识别当前用户成员行。

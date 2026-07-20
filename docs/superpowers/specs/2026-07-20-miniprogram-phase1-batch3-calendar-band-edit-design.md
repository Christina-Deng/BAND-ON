# BAND·ON 小程序 — Phase 1 Batch 3 月历 + 编辑/退出 设计规格

**日期：** 2026-07-20  
**状态：** 实现中  
**前置：** Batch 1–2 已交付

## 目标

1. 练习页增加月历：切换月份，有打卡的日期高亮；点选某日可看当日记录摘要。  
2. 乐队详情可编辑队名与风格；可退出乐队（确认后 `DELETE /bands/:id/members/me`）。

## API

- `GET /practices?bandId=&month=YYYY-MM`  
- `PATCH /bands/:id` `{ name, stylePreferences? }`  
- `DELETE /bands/:id/members/me`

## 非目标

音频、节拍器/调音器、视觉换皮。

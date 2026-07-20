# Mini-program Phase 1 Band+Practice Batch 1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mini-program can create/join bands, open band detail with invite copy, and submit daily practice check-in with today panel + simple stats (Phase 1 Batch 1).

**Architecture:** Extend `POST /practices` to accept JSON (no audio) while keeping multipart for Web. Deepen existing `miniprogram/` tabs: band create/join/detail pages + practice tab wired to existing band/practice APIs with Bearer auth. Visual theming deferred.

**Tech Stack:** Fastify + Vitest (backend), native WeChat mini-program JS, existing `utils/request.js`.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-20-miniprogram-phase1-band-practice-batch1-design.md` only (Batch 1).
- Branch/worktree: `feat/wechat-miniprogram-demo` under `.worktrees/wechat-miniprogram-demo`; do not merge to main unless asked.
- No Rock theme / questionnaire / calendar / audio / metronome / tuner.
- API base: prefer `http://127.0.0.1:3000` in committed config (document LAN IP override in README).
- Commit style: `feat:` / `fix:` / `docs:`; do not push unless asked.
- Do not commit `.cursor/`, `.vercel/`, `miniprogram/project.private.config.json`.

## File map

| File | Responsibility |
|------|----------------|
| `backend/src/routes/practices.ts` | JSON + multipart create practice |
| `backend/tests/practicesJson.test.ts` | JSON create + 409 regression |
| `miniprogram/utils/config.js` | API base URL |
| `miniprogram/utils/band.js` | currentBandId storage |
| `miniprogram/utils/request.js` | optional timezone header helper |
| `miniprogram/pages/bands/*` | list, detail, create, join |
| `miniprogram/pages/practice/index.*` | check-in UI |
| `miniprogram/app.json` | register new pages |
| `miniprogram/README.md` | Batch 1 acceptance notes |

---

### Task 0: Commit connectivity fixes from demo week

**Files:**
- Modify: `miniprogram/utils/config.js` → `http://127.0.0.1:3000` + comment that LAN IP may be needed
- Modify: `miniprogram/utils/request.js` (richer fail message — already present)
- Modify: `miniprogram/README.md` (127.0.0.1 note)
- Revert accidental DevTools inline styles on `miniprogram/pages/login/index.wxml` if present
- Leave `project.config.json` / private config alone unless needed for `urlCheck: false` (already false)

- [ ] **Step 1: Set config to 127.0.0.1**

```js
// Prefer 127.0.0.1 in DevTools. If connect fails, set to your LAN IP (e.g. http://10.x.x.x:3000).
const API_BASE_URL = 'http://127.0.0.1:3000';
module.exports = { API_BASE_URL };
```

- [ ] **Step 2: Restore login wxml without inline style junk**

```xml
<view class="page login">
```

- [ ] **Step 3: Commit**

```bash
git add miniprogram/utils/config.js miniprogram/utils/request.js miniprogram/README.md miniprogram/pages/login/index.wxml
git commit -m "$(cat <<'EOF'
fix: stabilize mini-program local API base and connection errors

EOF
)"
```

---

### Task 1: Backend JSON `POST /practices`

**Files:**
- Create: `backend/tests/practicesJson.test.ts`
- Modify: `backend/src/routes/practices.ts`

**Interfaces:**
- Consumes: `practiceService.createPractice`, `readPracticeTimezoneHeader`
- Produces: JSON body `{ bandId, durationMinutes, note? }` → 201 `{ practice }`; multipart unchanged

- [ ] **Step 1: Write failing tests**

Create `backend/tests/practicesJson.test.ts` following patterns in `backend/tests/community.test.ts` (register/login cookie, create band, then):

1. `POST /practices` with `Content-Type: application/json`, Bearer or cookie, body `{ bandId, durationMinutes: 30, note: '练了' }` → 201, `practice.durationMinutes === 30`
2. Same user same band same day second POST → 409
3. Multipart-only path still works: one inject with FormData-like payload OR skip if hard — at minimum ensure JSON path does not break existing practice tests if any

Use cookie auth from login like other tests (simpler than Bearer).

- [ ] **Step 2: Run test — expect FAIL**

`cd backend && npm test -- tests/practicesJson.test.ts`

- [ ] **Step 3: Implement dual content-type handler**

At start of `POST /practices` handler:

```ts
const contentType = String(request.headers['content-type'] ?? '');
const timeZone = readPracticeTimezoneHeader(request.headers['x-practice-timezone']);

if (contentType.includes('application/json')) {
  const body = request.body as {
    bandId?: string;
    durationMinutes?: number;
    note?: string;
  };
  const bandId = body.bandId ?? '';
  const durationMinutes = Number(body.durationMinutes);
  const note = body.note;
  if (!bandId || !durationMinutes) {
    return reply.status(400).send({
      error: { code: 'VALIDATION_ERROR', message: '请填写乐队和练习时长' },
    });
  }
  try {
    const practice = await practiceService.createPractice(
      { bandId, userId: request.userId!, durationMinutes, note },
      timeZone,
    );
    return reply.status(201).send({ practice });
  } catch (error) {
    const err = error as Error & { statusCode?: number };
    return reply.status(err.statusCode ?? 500).send({
      error: { code: 'CREATE_PRACTICE_FAILED', message: err.message },
    });
  }
}

// existing multipart loop unchanged below...
```

Do **not** call `request.parts()` when handling JSON.

- [ ] **Step 4: Tests pass + full suite**

`cd backend && npm test -- tests/practicesJson.test.ts` then `npm test`

- [ ] **Step 5: Commit**

```bash
git add backend/src/routes/practices.ts backend/tests/practicesJson.test.ts
git commit -m "$(cat <<'EOF'
feat: accept JSON body for practice check-in without audio

EOF
)"
```

---

### Task 2: Band helpers + create / join / detail pages

**Files:**
- Create: `miniprogram/utils/band.js`
- Create: `miniprogram/pages/bands/detail/{index.js,wxml,wxss,json}`
- Create: `miniprogram/pages/bands/create/{index.js,wxml,wxss,json}`
- Create: `miniprogram/pages/bands/join/{index.js,wxml,wxss,json}`
- Modify: `miniprogram/pages/bands/index.*`
- Modify: `miniprogram/app.json` (register pages **before** login page; after bands/index)

**Interfaces:**
- `getCurrentBandId(): string` / `setCurrentBandId(id: string): void`
- APIs via `request`: `POST /bands`, `POST /bands/join`, `GET /bands/:id`

- [ ] **Step 1: `utils/band.js`**

```js
const KEY = 'current_band_id';
function getCurrentBandId() { return wx.getStorageSync(KEY) || ''; }
function setCurrentBandId(id) { wx.setStorageSync(KEY, id || ''); }
module.exports = { getCurrentBandId, setCurrentBandId };
```

- [ ] **Step 2: Create page** — form name → `POST /bands` `{ name, stylePreferences: [] }` → `setCurrentBandId` → `wx.navigateBack` or switch to detail

- [ ] **Step 3: Join page** — inviteCode → `POST /bands/join` → set current → back/list

- [ ] **Step 4: Detail page** — `onLoad(options.id)` → `GET /bands/:id` → show name, members (`user.displayName` + instrument if present), inviteCode with `wx.setClipboardData`, button 「去打卡」→ `setCurrentBandId` + `wx.switchTab({ url: '/pages/practice/index' })`

- [ ] **Step 5: List page** — buttons 创建/加入; tap band → `/pages/bands/detail?id=`

- [ ] **Step 6: Register routes in `app.json` `pages` array:**
  `pages/bands/detail/index`, `pages/bands/create/index`, `pages/bands/join/index`

- [ ] **Step 7: Commit**

```bash
git add miniprogram/utils/band.js miniprogram/pages/bands miniprogram/app.json
git commit -m "$(cat <<'EOF'
feat: add band create, join, and detail pages in mini-program

EOF
)"
```

---

### Task 3: Practice tab check-in UI

**Files:**
- Modify: `miniprogram/pages/practice/index.js|wxml|wxss|json`
- Modify: `miniprogram/utils/request.js` — attach `X-Practice-Timezone: Asia/Shanghai` on all requests (or only practice calls)

**Interfaces:**
- `GET /bands/me` for picker
- `POST /practices` JSON
- `GET /practices/today?bandId=`
- `GET /practices/stats?bandId=`

- [ ] **Step 1: Timezone header in request.js**

Add to `header`: `'X-Practice-Timezone': 'Asia/Shanghai'`

- [ ] **Step 2: Practice page UI**

- Band picker (`picker` or buttons from `bands`)
- Inputs: durationMinutes (number), note (text)
- Submit → POST JSON → toast success → reload today + stats
- Sections: 今日队友 (`members` with checked-in flag per API shape), 我的统计 (`stats.personal.streakDays` and week minutes if present)
- Empty band: hint to create/join first
- 409 → show message

Inspect `getTodayStatus` / stats response fields from backend or web types before binding — use defensive optional chaining.

- [ ] **Step 3: Commit**

```bash
git add miniprogram/pages/practice miniprogram/utils/request.js
git commit -m "$(cat <<'EOF'
feat: wire practice tab to check-in, today panel, and stats

EOF
)"
```

---

### Task 4: README acceptance + smoke

**Files:**
- Modify: `miniprogram/README.md` — Batch 1 checklist

- [ ] Document: create/join/detail/check-in steps; remind backend `npm run dev` must stay open; 127.0.0.1 vs LAN
- [ ] Run `cd backend && npm test` (expect green)
- [ ] Commit docs

```bash
git add miniprogram/README.md
git commit -m "$(cat <<'EOF'
docs: add Batch 1 band and practice acceptance checklist

EOF
)"
```

---

## Spec coverage

| Spec item | Task |
|-----------|------|
| JSON POST /practices | 1 |
| Create / join / detail / invite copy | 2 |
| Practice form + today + stats | 3 |
| currentBandId | 2–3 |
| No visual / audio / questionnaire | respected |
| Connectivity notes | 0, 4 |

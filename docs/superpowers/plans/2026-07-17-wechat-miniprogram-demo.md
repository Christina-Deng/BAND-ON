# WeChat Miniprogram Demo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a native WeChat mini-program demo under `miniprogram/` that logs in against the local Fastify API with Bearer JWT and shows the user's bands, plus shell tabs for practice / community / me.

**Architecture:** Extend backend `authenticate` to accept `Authorization: Bearer` (cookie unchanged for Web). Login response also returns `token` in JSON. Mini-program stores the token and calls existing `/auth/me` and `/bands/me`. Non-core tabs are placeholder or local mock only.

**Tech Stack:** Native WeChat mini-program (WXML/WXSS/JS), Fastify + JWT (existing), Vitest inject tests, WeChat DevTools for manual QA.

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-17-wechat-miniprogram-demo-design.md` only.
- AppID: `wx7605763c0d34d4eb`.
- API base URL default: `http://localhost:3000` (no Railway this plan).
- No publish / no `wx.login` / no register / no create-join band in mini-program.
- Do not commit `.cursor/`, `.vercel/`, or `miniprogram/project.private.config.json`.
- Commit style: `feat:` / `fix:` / `docs:` + short English or Chinese body; **do not push** unless user asks.
- Band detail page is **out of scope** (omit).

## File map

| File | Responsibility |
|------|----------------|
| `backend/src/middleware/authenticate.ts` | Cookie then Bearer token extraction |
| `backend/src/routes/auth.ts` | Login body includes `token` |
| `backend/tests/bearerAuth.test.ts` | Bearer + login token contract tests |
| `miniprogram/app.js` / `app.json` / `app.wxss` | App lifecycle, TabBar, global styles |
| `miniprogram/project.config.json` | AppID + compile settings |
| `miniprogram/utils/config.js` | `API_BASE_URL` |
| `miniprogram/utils/auth.js` | Token get/set/clear |
| `miniprogram/utils/request.js` | `wx.request` wrapper + 401 → login |
| `miniprogram/pages/login/*` | Email/password login |
| `miniprogram/pages/bands/*` | Real `GET /bands/me` list |
| `miniprogram/pages/practice/*` | Placeholder |
| `miniprogram/pages/community/*` | Local mock posts |
| `miniprogram/pages/me/*` | Profile + logout |
| `miniprogram/assets/tab/*.png` | TabBar icons |
| `miniprogram/README.md` | How to open in DevTools + local checklist |
| `.gitignore` | Ignore `project.private.config.json` |

---

### Task 1: Backend Bearer auth + login returns token

**Files:**
- Create: `backend/tests/bearerAuth.test.ts`
- Modify: `backend/src/middleware/authenticate.ts`
- Modify: `backend/src/routes/auth.ts` (login return only)

**Interfaces:**
- Consumes: `verifyToken(token: string)` from `authService`
- Produces: `authenticate` accepts cookie **or** `Authorization: Bearer <jwt>`; `POST /auth/login` JSON `{ user, token }` (still sets cookie)

- [ ] **Step 1: Write the failing tests**

Create `backend/tests/bearerAuth.test.ts`:

```ts
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

const USER = {
  email: 'bearer-auth@test.com',
  password: 'secret123',
  displayName: 'Bearer测试',
};

describe('Bearer auth', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
    await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: USER,
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: USER.email } });
    await app.close();
    await prisma.$disconnect();
  });

  it('login response includes token and cookie still works for /auth/me', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: USER.email, password: USER.password },
    });
    expect(login.statusCode).toBe(200);
    const body = login.json();
    expect(body.user.email).toBe(USER.email);
    expect(typeof body.token).toBe('string');
    expect(body.token.length).toBeGreaterThan(10);

    const cookie = login.cookies.find((c) => c.name === 'token');
    expect(cookie?.value).toBeTruthy();

    const meCookie = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { cookie: `token=${cookie!.value}` },
    });
    expect(meCookie.statusCode).toBe(200);
    expect(meCookie.json().user.email).toBe(USER.email);
  });

  it('Authorization Bearer alone can call /auth/me', async () => {
    const login = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: USER.email, password: USER.password },
    });
    const { token } = login.json();

    const me = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().user.email).toBe(USER.email);
  });

  it('invalid Bearer returns 401', async () => {
    const me = await app.inject({
      method: 'GET',
      url: '/auth/me',
      headers: { authorization: 'Bearer not-a-real-token' },
    });
    expect(me.statusCode).toBe(401);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `cd backend && npm test -- tests/bearerAuth.test.ts`

Expected: FAIL (login body missing `token` and/or Bearer not accepted).

- [ ] **Step 3: Implement authenticate Bearer fallback**

Replace `backend/src/middleware/authenticate.ts` with:

```ts
import type { FastifyReply, FastifyRequest } from 'fastify';
import { verifyToken } from '../services/authService.js';

declare module 'fastify' {
  interface FastifyRequest {
    userId?: string;
  }
}

function extractToken(request: FastifyRequest): string | undefined {
  const cookieToken = request.cookies.token;
  if (cookieToken) return cookieToken;

  const header = request.headers.authorization;
  if (!header) return undefined;
  const match = /^Bearer\s+(.+)$/i.exec(header);
  return match?.[1]?.trim() || undefined;
}

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
): Promise<void> {
  const token = extractToken(request);
  if (!token) {
    return reply.status(401).send({ error: { code: 'UNAUTHORIZED', message: '未登录' } });
  }

  try {
    const payload = verifyToken(token);
    request.userId = payload.userId;
  } catch {
    return reply.status(401).send({ error: { code: 'UNAUTHORIZED', message: '登录已失效' } });
  }
}
```

- [ ] **Step 4: Return token from login**

In `backend/src/routes/auth.ts`, change the successful login return from `return { user };` to:

```ts
      return { user, token };
```

(Keep `reply.setCookie(...)` unchanged.)

- [ ] **Step 5: Run tests to verify they pass**

Run: `cd backend && npm test -- tests/bearerAuth.test.ts`

Expected: PASS (all 3 tests).

Also run: `cd backend && npm test`

Expected: full suite still PASS (cookie-based tests unchanged).

- [ ] **Step 6: Commit**

```bash
git add backend/src/middleware/authenticate.ts backend/src/routes/auth.ts backend/tests/bearerAuth.test.ts
git commit -m "$(cat <<'EOF'
feat: accept Bearer JWT and return token on login for mini-program

EOF
)"
```

---

### Task 2: Scaffold `miniprogram/` app shell + request helpers

**Files:**
- Create: `miniprogram/project.config.json`
- Create: `miniprogram/app.js`, `miniprogram/app.json`, `miniprogram/app.wxss`
- Create: `miniprogram/sitemap.json`
- Create: `miniprogram/utils/config.js`, `auth.js`, `request.js`
- Create: `miniprogram/assets/tab/bands.png`, `bands-active.png`, `practice.png`, `practice-active.png`, `community.png`, `community-active.png`, `me.png`, `me-active.png` (simple solid icons)
- Modify: `.gitignore` (add `miniprogram/project.private.config.json`)

**Interfaces:**
- Consumes: none from Task 1 at runtime yet
- Produces:
  - `getToken(): string`
  - `setToken(token: string): void`
  - `clearToken(): void`
  - `request({ url, method, data, auth }): Promise<any>` — relative `url` like `/auth/login`; attaches Bearer when `auth !== false` and token exists; on HTTP 401 clears token and `wx.reLaunch` to login

- [ ] **Step 1: Update `.gitignore`**

Append:

```
miniprogram/project.private.config.json
```

- [ ] **Step 2: Create config + auth + request utils**

`miniprogram/utils/config.js`:

```js
const API_BASE_URL = 'http://localhost:3000';

module.exports = {
  API_BASE_URL,
};
```

`miniprogram/utils/auth.js`:

```js
const TOKEN_KEY = 'band_on_token';

function getToken() {
  return wx.getStorageSync(TOKEN_KEY) || '';
}

function setToken(token) {
  wx.setStorageSync(TOKEN_KEY, token);
}

function clearToken() {
  wx.removeStorageSync(TOKEN_KEY);
}

module.exports = {
  getToken,
  setToken,
  clearToken,
};
```

`miniprogram/utils/request.js`:

```js
const { API_BASE_URL } = require('./config');
const { getToken, clearToken } = require('./auth');

function request({ url, method = 'GET', data, auth = true }) {
  const header = {
    'content-type': 'application/json',
  };
  if (auth) {
    const token = getToken();
    if (token) {
      header.Authorization = `Bearer ${token}`;
    }
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}${url}`,
      method,
      data,
      header,
      success(res) {
        if (res.statusCode === 401) {
          clearToken();
          wx.reLaunch({ url: '/pages/login/index' });
          reject(new Error('未登录'));
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
          return;
        }
        const message =
          (res.data && res.data.error && res.data.error.message) ||
          '请求失败';
        reject(new Error(message));
      },
      fail() {
        reject(new Error('连不上服务器，请先启动 backend'));
      },
    });
  });
}

module.exports = {
  request,
};
```

- [ ] **Step 3: Create app entry**

`miniprogram/app.js`:

```js
const { getToken } = require('./utils/auth');

App({
  onLaunch() {
    // Token presence is checked by pages; login is the only non-tab entry.
    this.globalData = {
      hasToken: !!getToken(),
    };
  },
});
```

`miniprogram/app.json`:

```json
{
  "pages": [
    "pages/bands/index",
    "pages/practice/index",
    "pages/community/index",
    "pages/me/index",
    "pages/login/index"
  ],
  "window": {
    "navigationBarTitleText": "BAND·ON",
    "navigationBarBackgroundColor": "#1a1a1a",
    "navigationBarTextStyle": "white",
    "backgroundColor": "#f5f5f5"
  },
  "tabBar": {
    "color": "#888888",
    "selectedColor": "#1a1a1a",
    "backgroundColor": "#ffffff",
    "list": [
      {
        "pagePath": "pages/bands/index",
        "text": "乐队",
        "iconPath": "assets/tab/bands.png",
        "selectedIconPath": "assets/tab/bands-active.png"
      },
      {
        "pagePath": "pages/practice/index",
        "text": "练习",
        "iconPath": "assets/tab/practice.png",
        "selectedIconPath": "assets/tab/practice-active.png"
      },
      {
        "pagePath": "pages/community/index",
        "text": "社区",
        "iconPath": "assets/tab/community.png",
        "selectedIconPath": "assets/tab/community-active.png"
      },
      {
        "pagePath": "pages/me/index",
        "text": "我的",
        "iconPath": "assets/tab/me.png",
        "selectedIconPath": "assets/tab/me-active.png"
      }
    ]
  },
  "style": "v2",
  "sitemapLocation": "sitemap.json"
}
```

`miniprogram/app.wxss`:

```css
page {
  background: #f5f5f5;
  color: #1a1a1a;
  font-size: 28rpx;
  box-sizing: border-box;
}

.page {
  padding: 32rpx;
}

.hint {
  color: #666;
  line-height: 1.6;
}

.btn-primary {
  margin-top: 24rpx;
  background: #1a1a1a;
  color: #fff;
}
```

`miniprogram/sitemap.json`:

```json
{
  "desc": "demo only",
  "rules": [{ "action": "allow", "page": "*" }]
}
```

`miniprogram/project.config.json`:

```json
{
  "description": "BAND·ON WeChat mini-program demo",
  "packOptions": {
    "ignore": [],
    "include": []
  },
  "setting": {
    "bundle": false,
    "es6": true,
    "postcss": true,
    "minified": false,
    "urlCheck": false,
    "compileWorklet": false,
    "uglifyFileName": false,
    "uploadWithSourceMap": true,
    "enhance": true,
    "packNpmManually": false,
    "packNpmRelationList": [],
    "minifyWXSS": true,
    "minifyWXML": true,
    "localPlugins": false,
    "disableUseStrict": false,
    "condition": false,
    "swc": false,
    "disableSWC": true,
    "babelSetting": {
      "ignore": [],
      "disablePlugins": [],
      "outputPath": ""
    }
  },
  "compileType": "miniprogram",
  "libVersion": "3.5.5",
  "appid": "wx7605763c0d34d4eb",
  "projectname": "band-on",
  "condition": {},
  "editorSetting": {
    "tabIndent": "insertSpaces",
    "tabSize": 2
  }
}
```

- [ ] **Step 4: Create minimal TabBar PNG icons**

From repo root, run (creates 81×81 solid PNGs via Node, no extra deps):

```bash
node <<'NODE'
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const dir = path.join('miniprogram', 'assets', 'tab');
fs.mkdirSync(dir, { recursive: true });

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(r, g, b) {
  const w = 81, h = 81;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const i = row + 1 + x * 4;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
const files = {
  'bands.png': [136,136,136], 'bands-active.png': [26,26,26],
  'practice.png': [136,136,136], 'practice-active.png': [26,26,26],
  'community.png': [136,136,136], 'community-active.png': [26,26,26],
  'me.png': [136,136,136], 'me-active.png': [26,26,26],
};
for (const [name, rgb] of Object.entries(files)) {
  fs.writeFileSync(path.join(dir, name), png(...rgb));
}
console.log('ok', Object.keys(files).length);
NODE
```

Expected: prints `ok 8`.

- [ ] **Step 5: Create stub page files so the project compiles**

For each of `bands`, `practice`, `community`, `me`, `login`, create four files under `miniprogram/pages/<name>/`:

`index.json` → `{ "usingComponents": {} }`  
`index.wxml` → `<view class="page"><text>{{title}}</text></view>`  
`index.wxss` → (empty or `@import` not needed)  
`index.js` → minimal Page:

```js
Page({
  data: { title: '…' },
});
```

Use titles: 乐队 / 练习 / 社区 / 我的 / 登录 respectively. Full page logic comes in later tasks; stubs must exist now so DevTools can open the project.

- [ ] **Step 6: Commit**

```bash
git add .gitignore miniprogram
git commit -m "$(cat <<'EOF'
feat: scaffold native WeChat mini-program shell and API helpers

EOF
)"
```

---

### Task 3: Login page (real `POST /auth/login`)

**Files:**
- Modify: `miniprogram/pages/login/index.js`
- Modify: `miniprogram/pages/login/index.wxml`
- Modify: `miniprogram/pages/login/index.wxss`
- Modify: `miniprogram/pages/login/index.json` (navigation title)
- Modify: `miniprogram/pages/bands/index.js` (gate: no token → login)

**Interfaces:**
- Consumes: `request`, `setToken`, `getToken`
- Produces: On success stores token and `wx.switchTab` to `/pages/bands/index`

- [ ] **Step 1: Implement login UI + logic**

`miniprogram/pages/login/index.json`:

```json
{
  "navigationBarTitleText": "登录",
  "usingComponents": {}
}
```

`miniprogram/pages/login/index.wxml`:

```xml
<view class="page login">
  <view class="brand">BAND·ON</view>
  <view class="hint">使用与网页相同的邮箱密码（本机后端）</view>
  <input class="field" type="text" placeholder="邮箱" value="{{email}}" bindinput="onEmail" />
  <input class="field" password placeholder="密码" value="{{password}}" bindinput="onPassword" />
  <button class="btn-primary" loading="{{loading}}" bindtap="onSubmit">登录</button>
  <view wx:if="{{error}}" class="error">{{error}}</view>
</view>
```

`miniprogram/pages/login/index.wxss`:

```css
.login .brand {
  font-size: 48rpx;
  font-weight: 700;
  margin-bottom: 16rpx;
}
.field {
  margin-top: 24rpx;
  padding: 20rpx 24rpx;
  background: #fff;
  border-radius: 12rpx;
}
.error {
  margin-top: 24rpx;
  color: #b00020;
}
```

`miniprogram/pages/login/index.js`:

```js
const { request } = require('../../utils/request');
const { setToken, getToken } = require('../../utils/auth');

Page({
  data: {
    email: '',
    password: '',
    loading: false,
    error: '',
  },

  onShow() {
    if (getToken()) {
      wx.switchTab({ url: '/pages/bands/index' });
    }
  },

  onEmail(e) {
    this.setData({ email: e.detail.value.trim() });
  },

  onPassword(e) {
    this.setData({ password: e.detail.value });
  },

  async onSubmit() {
    const { email, password } = this.data;
    if (!email || !password) {
      this.setData({ error: '请填写邮箱和密码' });
      return;
    }
    this.setData({ loading: true, error: '' });
    try {
      const data = await request({
        url: '/auth/login',
        method: 'POST',
        data: { email, password },
        auth: false,
      });
      if (!data.token) {
        throw new Error('登录响应缺少 token，请确认后端已更新');
      }
      setToken(data.token);
      wx.switchTab({ url: '/pages/bands/index' });
    } catch (err) {
      this.setData({ error: err.message || '登录失败' });
    } finally {
      this.setData({ loading: false });
    }
  },
});
```

- [ ] **Step 2: Gate bands tab when logged out**

In `miniprogram/pages/bands/index.js` `onShow` (keep stub data for now; full fetch in Task 4):

```js
const { getToken } = require('../../utils/auth');

Page({
  data: {
    title: '乐队',
    bands: [],
    loading: false,
    error: '',
    empty: false,
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
  },
});
```

- [ ] **Step 3: Manual smoke (optional if backend running)**

With backend up: DevTools open `miniprogram/`, Details → local settings → enable **不校验合法域名**. Open login page, wrong password should show API message.

- [ ] **Step 4: Commit**

```bash
git add miniprogram/pages/login miniprogram/pages/bands/index.js
git commit -m "$(cat <<'EOF'
feat: add mini-program email login with Bearer token storage

EOF
)"
```

---

### Task 4: Bands list (real `GET /bands/me`)

**Files:**
- Modify: `miniprogram/pages/bands/index.js`
- Modify: `miniprogram/pages/bands/index.wxml`
- Modify: `miniprogram/pages/bands/index.wxss`
- Modify: `miniprogram/pages/bands/index.json`

**Interfaces:**
- Consumes: `request` → `{ bands: Array<{ id, name, members?: unknown[] }> }`
- Produces: List UI + empty copy from spec

- [ ] **Step 1: Implement bands page**

`index.json`: `{ "navigationBarTitleText": "我的乐队", "usingComponents": {} }`

`index.wxml`:

```xml
<view class="page">
  <view wx:if="{{loading}}" class="hint">加载中…</view>
  <view wx:elif="{{error}}" class="error">{{error}}</view>
  <block wx:else>
    <view wx:if="{{empty}}" class="hint">还没有乐队，请先在网页创建或加入</view>
    <view wx:for="{{bands}}" wx:key="id" class="band-card">
      <view class="band-name">{{item.name}}</view>
      <view class="band-meta">成员 {{item.memberCount}} 人</view>
    </view>
  </block>
</view>
```

`index.wxss`:

```css
.band-card {
  background: #fff;
  padding: 28rpx;
  border-radius: 16rpx;
  margin-bottom: 20rpx;
}
.band-name {
  font-size: 32rpx;
  font-weight: 600;
}
.band-meta {
  margin-top: 8rpx;
  color: #666;
  font-size: 24rpx;
}
.error {
  color: #b00020;
}
```

`index.js`:

```js
const { getToken } = require('../../utils/auth');
const { request } = require('../../utils/request');

Page({
  data: {
    bands: [],
    loading: false,
    error: '',
    empty: false,
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    this.loadBands();
  },

  async loadBands() {
    this.setData({ loading: true, error: '', empty: false });
    try {
      const data = await request({ url: '/bands/me', method: 'GET' });
      const bands = (data.bands || []).map((b) => ({
        id: b.id,
        name: b.name,
        memberCount: Array.isArray(b.members) ? b.members.length : 0,
      }));
      this.setData({
        bands,
        empty: bands.length === 0,
      });
    } catch (err) {
      this.setData({ error: err.message || '加载失败' });
    } finally {
      this.setData({ loading: false });
    }
  },
});
```

- [ ] **Step 2: Commit**

```bash
git add miniprogram/pages/bands
git commit -m "$(cat <<'EOF'
feat: show my bands list from GET /bands/me in mini-program

EOF
)"
```

---

### Task 5: Practice placeholder + community mock + me page

**Files:**
- Modify: `miniprogram/pages/practice/*`
- Modify: `miniprogram/pages/community/*`
- Modify: `miniprogram/pages/me/*`

**Interfaces:**
- Consumes: `request` for `GET /auth/me`; `clearToken` on logout
- Produces: Shell tabs per spec

- [ ] **Step 1: Practice placeholder**

`index.json`: title `练习`  
`index.wxml`:

```xml
<view class="page">
  <view class="hint">练习打卡功能开发中，请先在网页使用。</view>
</view>
```

`index.js`: `Page({});`

- [ ] **Step 2: Community mock**

`index.json`: title `社区`  
`index.wxml`:

```xml
<view class="page">
  <view class="hint">以下为 demo 假数据，未接真实社区 API。</view>
  <view wx:for="{{posts}}" wx:key="id" class="post">
    <view class="post-title">{{item.title}}</view>
    <view class="post-meta">{{item.typeLabel}} · {{item.author}}</view>
  </view>
</view>
```

`index.wxss`:

```css
.post {
  background: #fff;
  padding: 24rpx;
  border-radius: 12rpx;
  margin-top: 20rpx;
}
.post-title { font-weight: 600; }
.post-meta { margin-top: 8rpx; color: #666; font-size: 24rpx; }
```

`index.js`:

```js
Page({
  data: {
    posts: [
      { id: '1', title: '周末 Livehouse 拼场', typeLabel: '演出通告', author: 'Demo' },
      { id: '2', title: '缺一名贝斯手（流行）', typeLabel: '乐队征集', author: 'Demo' },
      { id: '3', title: '校园活动找乐队报价', typeLabel: '演出需求', author: 'Demo' },
    ],
  },
});
```

- [ ] **Step 3: Me page with logout**

`index.json`: title `我的`  
`index.wxml`:

```xml
<view class="page">
  <view wx:if="{{loading}}" class="hint">加载中…</view>
  <block wx:else>
    <view class="name">{{displayName}}</view>
    <view class="hint">{{email}}</view>
    <button class="btn-primary" bindtap="onLogout">退出登录</button>
  </block>
</view>
```

`index.js`:

```js
const { getToken, clearToken } = require('../../utils/auth');
const { request } = require('../../utils/request');

Page({
  data: {
    displayName: '',
    email: '',
    loading: false,
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    this.loadMe();
  },

  async loadMe() {
    this.setData({ loading: true });
    try {
      const data = await request({ url: '/auth/me', method: 'GET' });
      this.setData({
        displayName: data.user.displayName,
        email: data.user.email,
      });
    } catch (err) {
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onLogout() {
    clearToken();
    wx.reLaunch({ url: '/pages/login/index' });
  },
});
```

Also gate `practice` / `community` lightly: optional — not required by spec; TabBar remains reachable when logged in. If user opens practice while logged out via cold start on that tab, add the same `getToken` check + `reLaunch` to login in `onShow` for practice and community for consistency.

- [ ] **Step 4: Commit**

```bash
git add miniprogram/pages/practice miniprogram/pages/community miniprogram/pages/me
git commit -m "$(cat <<'EOF'
feat: add practice placeholder, community mock, and me/logout pages

EOF
)"
```

---

### Task 6: Mini-program README + parent README pointer

**Files:**
- Create: `miniprogram/README.md`
- Modify: `README.md` (Phase roadmap: add Planned mini-program demo line + link to spec/plan)

**Interfaces:** none

- [ ] **Step 1: Write `miniprogram/README.md`**

```markdown
# BAND·ON 微信小程序 Demo（不发布）

原生小程序，对接本机后端 `http://localhost:3000`。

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
```

- [ ] **Step 2: Add roadmap bullet in root `README.md` under Planned**

Add:

```markdown
- WeChat mini-program demo（原生，不发布）— [spec](docs/superpowers/specs/2026-07-17-wechat-miniprogram-demo-design.md) · [plan](docs/superpowers/plans/2026-07-17-wechat-miniprogram-demo.md)
```

- [ ] **Step 3: Commit**

```bash
git add miniprogram/README.md README.md
git commit -m "$(cat <<'EOF'
docs: document mini-program DevTools setup and roadmap link

EOF
)"
```

---

### Task 7: End-to-end manual verification

**Files:** none (QA only)

- [ ] **Step 1: Start backend**

```bash
docker compose up -d
cd backend && npm run dev
```

Expected: API listens on `:3000` (or existing port from project).

- [ ] **Step 2: Open in WeChat DevTools**

Import `miniprogram/`, confirm AppID, enable 不校验合法域名.

- [ ] **Step 3: Walk checklist from spec §9**

1. Login with a local Web account  
2. Bands list matches Web  
3. Logout → login required again  
4. Practice + community tabs open without crash  

- [ ] **Step 4: If anything fails, fix in-place then re-verify** (no new scope)

- [ ] **Step 5: Mark plan tasks complete in this file** (checkboxes) when done — optional commit:

```bash
git add docs/superpowers/plans/2026-07-17-wechat-miniprogram-demo.md
git commit -m "$(cat <<'EOF'
docs: check off completed mini-program demo plan tasks

EOF
)"
```

---

## Spec coverage self-check

| Spec requirement | Task |
|------------------|------|
| Native mini-program in `miniprogram/` | 2 |
| AppID + local URL + 不校验域名 docs | 2, 6, 7 |
| Bearer + login `{ user, token }` | 1 |
| Login → bands real path | 3, 4 |
| Practice placeholder | 5 |
| Community mock 2–3 posts | 5 |
| Me + logout | 5 |
| Empty bands copy | 4 |
| Network / 401 errors | 2, 3, 4 |
| Backend tests for Bearer | 1 |
| No band detail / no Railway / no publish | respected (omitted) |

# Mini-program Band UI Web Parity Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle and restructure mini-program band list + detail (and create/join tokens) to match web mobile `BandSection` hierarchy and Rock theme.

**Architecture:** Add shared Rock utility classes in `miniprogram/styles/rock.wxss`, import via `app.wxss`. Restructure `band-detail` WXML to a single poster card (name → invite → CTAs → banner → member cards). Apply the same tokens to `bands` list and lightly to create/join/edit/profile shells. No API or route changes.

**Tech Stack:** WeChat mini-program (WXML/WXSS/JS), existing `request` / `music` utils, Rock tokens from web (`#121212`, `#1a1a1a`, `#ef4444`, `#dc2626`).

**Spec:** `docs/superpowers/specs/2026-07-20-miniprogram-band-ui-web-parity-design.md`

## Global Constraints

- Scope: band list, band detail, create/join visual tokens only; practice / me / community stay as-is
- No rehearsal plan feature
- No new pages or backend changes
- No custom font files this round (system bold + tracking for band name)
- Keep existing navigation and API behavior
- Worktree: `/Users/christinadeng/Projects/bandmate/.worktrees/wechat-miniprogram-demo`
- Branch: `feat/wechat-miniprogram-demo`

## File map

| File | Role |
|------|------|
| `miniprogram/styles/rock.wxss` | Shared Rock colors + button/card utilities |
| `miniprogram/app.wxss` | `@import` rock; page defaults for band pages via classes |
| `miniprogram/app.json` | Window `backgroundColor` → `#121212` (nav already dark) |
| `miniprogram/utils/music.js` | Add `formatStylePreferences(ids)` |
| `miniprogram/pages/band-detail/*` | Full layout + member card data |
| `miniprogram/pages/bands/*` | List dark cards + secondary create/join |
| `miniprogram/pages/band-create/*`, `band-join/*`, `band-edit/*`, `band-profile/*` | Apply rock page/field/button classes only |

---

### Task 1: Rock shared styles + style label helper

**Files:**
- Create: `miniprogram/styles/rock.wxss`
- Modify: `miniprogram/app.wxss`
- Modify: `miniprogram/app.json` (`window.backgroundColor`)
- Modify: `miniprogram/utils/music.js`

**Interfaces:**
- Produces: CSS classes `page-rock`, `rock-card`, `rock-btn`, `rock-btn-primary`, `rock-btn-outline`, `rock-btn-accent-outline`, `rock-btn-ghost`, `rock-link`, `rock-muted`, `rock-code`
- Produces: `formatStylePreferences(ids: string[]): string` from `music.js`

- [ ] **Step 1: Create `miniprogram/styles/rock.wxss`**

```css
/* Rock tokens — align web theme */
.page-rock {
  min-height: 100vh;
  background: #121212;
  color: #fafafa;
  padding: 32rpx;
  box-sizing: border-box;
}

.rock-card {
  background: #1a1a1a;
  border: 1rpx solid #333333;
  border-radius: 24rpx;
  padding: 40rpx;
}

.rock-muted {
  color: #a3a3a3;
}

.rock-muted-sm {
  color: #737373;
  font-size: 22rpx;
}

.rock-code {
  display: inline-block;
  background: #262626;
  color: #fafafa;
  padding: 8rpx 16rpx;
  border-radius: 8rpx;
  font-family: monospace;
  letter-spacing: 2rpx;
}

.rock-link {
  color: #ef4444;
  font-size: 26rpx;
}

.rock-btn {
  margin: 0;
  padding: 16rpx 28rpx;
  font-size: 26rpx;
  line-height: 1.4;
  border-radius: 16rpx;
  font-weight: 500;
}

.rock-btn::after {
  border: none;
}

.rock-btn-primary {
  background: #dc2626;
  color: #ffffff;
}

.rock-btn-outline {
  background: transparent;
  color: #d4d4d4;
  border: 1rpx solid #525252;
}

.rock-btn-accent-outline {
  background: transparent;
  color: #ef4444;
  border: 1rpx solid #ef4444;
}

.rock-btn-ghost {
  background: transparent;
  color: #a3a3a3;
  border: 1rpx solid #525252;
}

.rock-banner {
  margin-top: 24rpx;
  padding: 24rpx;
  border-radius: 16rpx;
  background: rgba(220, 38, 38, 0.12);
  border: 1rpx solid rgba(220, 38, 38, 0.35);
  color: #fca5a5;
  font-size: 26rpx;
  line-height: 1.5;
}

.rock-field {
  margin-top: 24rpx;
  padding: 24rpx;
  background: #1a1a1a;
  border: 1rpx solid #333333;
  border-radius: 16rpx;
  color: #fafafa;
}

.rock-hint {
  color: #a3a3a3;
  line-height: 1.6;
}

.rock-error {
  color: #f87171;
  margin-top: 16rpx;
}
```

- [ ] **Step 2: Update `app.wxss` and `app.json`**

`app.wxss`:

```css
@import './styles/rock.wxss';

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

`app.json` — set `"backgroundColor": "#121212"` under `window` (nav bar already `#1a1a1a`). Leave tabBar colors unchanged this round.

- [ ] **Step 3: Add `formatStylePreferences` to `music.js`**

```js
function formatStylePreferences(ids) {
  if (!ids || !ids.length) return '';
  return ids
    .map((id) => {
      const found = MUSIC_STYLES.find((s) => s.id === id);
      return found ? found.label : id;
    })
    .join('、');
}

module.exports = {
  INSTRUMENTS,
  PLAYING_EXPERIENCE,
  MUSIC_STYLES,
  getInstrumentLabel,
  getSkillQuestions,
  formatStylePreferences,
};
```

- [ ] **Step 4: Smoke-check files exist**

Run:

```bash
test -f miniprogram/styles/rock.wxss && node -e "const m=require('./miniprogram/utils/music'); console.log(m.formatStylePreferences(['rock','punk']))"
```

Expected: prints `摇滚、朋克`

- [ ] **Step 5: Commit**

```bash
git add miniprogram/styles/rock.wxss miniprogram/app.wxss miniprogram/app.json miniprogram/utils/music.js
git commit -m "$(cat <<'EOF'
feat: add Rock shared styles for band UI parity

EOF
)"
```

---

### Task 2: Band detail — data + WXML structure

**Files:**
- Modify: `miniprogram/pages/band-detail/index.js`
- Modify: `miniprogram/pages/band-detail/index.wxml`
- Modify: `miniprogram/pages/band-detail/index.wxss`

**Interfaces:**
- Consumes: `formatStylePreferences`, rock CSS classes
- Produces data fields: `styleLine`, `starsFilled`/`starsEmpty` on each member (or computed in WXML via helper fields), `inviteShareText` builder in JS

- [ ] **Step 1: Enrich `loadBand` member mapping and band fields in `index.js`**

Require `formatStylePreferences`. In `loadBand`, after fetching band:

```js
const { getInstrumentLabel, formatStylePreferences, PLAYING_EXPERIENCE } = require('../../utils/music');

// inside map:
const answers = m.questionnaireAnswers;
const exp = answers && answers.playingExperience;
const expLabel = exp
  ? (PLAYING_EXPERIENCE.find((e) => e.value === exp) || {}).label || exp
  : '';
const styleIds = (answers && answers.stylePreferences) || [];
const skill = m.skillLevel || 1;
return {
  userId: m.user && m.user.id,
  displayName: (m.user && m.user.displayName) || '成员',
  instrumentLabel: getInstrumentLabel(m.instrument),
  skillLevel: skill,
  starsFilled: '★'.repeat(skill),
  starsEmpty: '★'.repeat(Math.max(0, 5 - skill)),
  hasProfile: Boolean(answers),
  isMe: userId && m.user && m.user.id === userId,
  experienceLabel: expLabel,
  stylesLabel: formatStylePreferences(styleIds),
};

// setData also:
styleLine: formatStylePreferences(band.stylePreferences || ''),
// if stylePreferences is array:
styleLine: formatStylePreferences(band.stylePreferences || []),
```

Add handlers:

```js
onCopyInviteShare() {
  const { name, inviteCode } = this.data;
  if (!inviteCode) return;
  const text = `加入乐队「${name}」\n邀请码：${inviteCode}`;
  wx.setClipboardData({
    data: text,
    success() {
      wx.showToast({ title: '已复制邀请', icon: 'success' });
    },
  });
},
```

Keep `onCopyInviteCode`, `onEditBand`, `onEditProfile`, `onLeaveBand`, `onGoPractice` as-is (update leave confirmColor to `#dc2626`).

Remove unused `mySkillLevel` / `myInstrumentLabel` from setData if WXML no longer shows profile summary (keep `myProfileComplete` for banner + button label).

- [ ] **Step 2: Replace `index.wxml` with web-aligned structure**

```xml
<view class="page-rock">
  <view wx:if="{{loading}}" class="rock-hint">加载中…</view>
  <view wx:elif="{{error}}" class="rock-error">{{error}}</view>
  <view wx:else class="rock-card">
    <view class="hero-name">{{name}}</view>
    <view wx:if="{{styleLine}}" class="rock-muted hero-style">风格：{{styleLine}}</view>

    <view class="invite-block">
      <view class="invite-row">
        <text class="rock-muted">邀请码：</text>
        <text class="rock-code">{{inviteCode}}</text>
        <text class="rock-link" bindtap="onCopyInviteCode">复制</text>
        <text class="rock-link" bindtap="onCopyInviteShare">复制邀请</text>
      </view>
      <view class="rock-muted-sm">复制邀请后发给队友即可加入</view>
    </view>

    <view class="cta-row">
      <button class="rock-btn rock-btn-outline" bindtap="onEditBand">编辑乐队</button>
      <button class="rock-btn rock-btn-accent-outline" bindtap="onEditProfile">
        {{myProfileComplete ? '编辑资料' : '完善资料'}}
      </button>
      <button class="rock-btn rock-btn-primary" bindtap="onGoPractice">去打卡</button>
      <button class="rock-btn rock-btn-ghost" loading="{{leaving}}" disabled="{{leaving}}" bindtap="onLeaveBand">退出乐队</button>
    </view>

    <view wx:if="{{!myProfileComplete}}" class="rock-banner">
      请先完善资料，以便团队了解你的水平和练习情况。
    </view>

    <view class="members">
      <view
        wx:for="{{members}}"
        wx:key="userId"
        class="member-card {{item.isMe ? 'member-self' : ''}}"
      >
        <view class="member-top">
          <view>
            <view class="member-name">{{item.displayName}}{{item.isMe ? '（我）' : ''}}</view>
            <view class="rock-muted member-inst">{{item.instrumentLabel}}</view>
          </view>
          <text wx:if="{{!item.hasProfile}}" class="member-badge">未完善</text>
        </view>
        <view class="member-stars">
          <text class="star-on">{{item.starsFilled}}</text><text class="star-off">{{item.starsEmpty}}</text>
        </view>
        <view wx:if="{{item.hasProfile}}" class="member-detail">
          <view class="rock-muted-sm" wx:if="{{item.experienceLabel}}">演奏年限 · {{item.experienceLabel}}</view>
          <view class="rock-muted-sm" wx:if="{{item.stylesLabel}}">风格 · {{item.stylesLabel}}</view>
        </view>
      </view>
    </view>
  </view>
</view>
```

- [ ] **Step 3: Replace `index.wxss`**

```css
.hero-name {
  font-size: 56rpx;
  font-weight: 700;
  letter-spacing: 4rpx;
  color: #ffffff;
  line-height: 1.2;
}

.hero-style {
  margin-top: 12rpx;
  font-size: 26rpx;
}

.invite-block {
  margin-top: 28rpx;
}

.invite-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16rpx;
}

.cta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16rpx;
  margin-top: 32rpx;
}

.cta-row .rock-btn {
  flex: 0 0 auto;
}

.members {
  margin-top: 40rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}

.member-card {
  background: #121212;
  border: 1rpx solid #333333;
  border-radius: 20rpx;
  padding: 28rpx;
}

.member-self {
  border-color: #ef4444;
  box-shadow: 0 0 0 2rpx rgba(239, 68, 68, 0.25);
}

.member-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16rpx;
}

.member-name {
  font-size: 30rpx;
  font-weight: 600;
}

.member-inst {
  margin-top: 6rpx;
  font-size: 26rpx;
}

.member-badge {
  font-size: 22rpx;
  color: #fbbf24;
  background: rgba(251, 191, 36, 0.12);
  padding: 4rpx 12rpx;
  border-radius: 8rpx;
}

.member-stars {
  margin-top: 20rpx;
  font-size: 28rpx;
  letter-spacing: 4rpx;
}

.star-on {
  color: #f87171;
}

.star-off {
  color: #333333;
}

.member-detail {
  margin-top: 16rpx;
  padding: 16rpx;
  border-radius: 12rpx;
  border: 1rpx solid #262626;
  background: rgba(0, 0, 0, 0.35);
}
```

- [ ] **Step 4: Manual verify in WeChat DevTools**

1. Open band detail: first screen shows name, invite, **去打卡** as filled red (not only at bottom)
2. No section titles「邀请码」「乐队设置」「我的资料」
3. Copy / 复制邀请 work
4. Member self has red border; incomplete shows 未完善
5. Edit / profile / leave / go practice still navigate correctly

- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/band-detail/
git commit -m "$(cat <<'EOF'
feat: align band detail layout with web mobile

EOF
)"
```

---

### Task 3: Band list + create/join/edit/profile token pass

**Files:**
- Modify: `miniprogram/pages/bands/index.wxml`, `index.wxss`
- Modify: `miniprogram/pages/band-create/index.wxml`, `index.wxss` (and join/edit/profile similarly)

**Interfaces:**
- Consumes: `page-rock`, `rock-card`, `rock-btn-*`, `rock-field`, `rock-hint`, `rock-error`

- [ ] **Step 1: Restyle bands list**

`index.wxml`:

```xml
<view class="page-rock">
  <view class="actions">
    <button class="rock-btn rock-btn-outline action-btn" bindtap="onCreate">创建</button>
    <button class="rock-btn rock-btn-outline action-btn" bindtap="onJoin">加入</button>
  </view>

  <view wx:if="{{loading}}" class="rock-hint">加载中…</view>
  <view wx:elif="{{error}}" class="rock-error">{{error}}</view>
  <block wx:else>
    <view wx:if="{{empty}}" class="rock-hint">还没有乐队，点击上方创建或加入</view>
    <view
      wx:for="{{bands}}"
      wx:key="id"
      class="rock-card band-card"
      data-id="{{item.id}}"
      bindtap="onBandTap"
    >
      <view class="band-name">{{item.name}}</view>
      <view class="rock-muted band-meta">成员 {{item.memberCount}} 人</view>
    </view>
  </block>
</view>
```

`index.wxss`:

```css
.actions {
  display: flex;
  gap: 20rpx;
  margin-bottom: 32rpx;
}

.action-btn {
  flex: 1;
}

.band-card {
  margin-bottom: 20rpx;
  padding: 32rpx;
}

.band-card:active {
  opacity: 0.9;
}

.band-name {
  font-size: 40rpx;
  font-weight: 700;
  letter-spacing: 2rpx;
  color: #ffffff;
}

.band-meta {
  margin-top: 12rpx;
  font-size: 24rpx;
}
```

- [ ] **Step 2: Apply rock classes to create / join / edit / profile shells**

For each page root: `class="page-rock"`. Replace white sections with `rock-card` or `rock-field`; primary submit → `rock-btn rock-btn-primary`; errors → `rock-error`; hints → `rock-hint`.

Style chips on edit/profile: unselected `#262626` border `#333`, selected `#dc2626` / white text.

Keep JS logic unchanged.

- [ ] **Step 3: Manual verify**

1. List: dark cards, create/join secondary, tap opens detail
2. Create/join/edit/profile readable on dark background, submit still works
3. Practice tab still light (expected)

- [ ] **Step 4: Commit**

```bash
git add miniprogram/pages/bands/ miniprogram/pages/band-create/ miniprogram/pages/band-join/ miniprogram/pages/band-edit/ miniprogram/pages/band-profile/
git commit -m "$(cat <<'EOF'
feat: apply Rock tokens to band list and form pages

EOF
)"
```

---

### Task 4: Acceptance pass against spec

**Files:** none (verification only)

- [ ] **Step 1: Walk acceptance checklist from spec**

1. Detail first screen: name, invite, primary 去打卡  
2. No section-title pile  
3. Member cards + self highlight + incomplete badge  
4. List + detail Rock dark  
5. Create/join/edit/profile/leave/practice navigation regression  
6. Practice/me/community may remain light  

- [ ] **Step 2: Fix any visual gaps found (same commit if small)**

- [ ] **Step 3: Final commit only if fixes landed; otherwise done**

---

## Spec coverage (self-review)

| Spec item | Task |
|-----------|------|
| Detail order name→invite→CTAs→banner→members | Task 2 |
| Remove section titles | Task 2 |
| Rock tokens | Task 1 |
| List dark cards | Task 3 |
| Create/join token pass | Task 3 |
| No rehearsal / no practice restyle | Global constraints |
| Member card stars / self / incomplete | Task 2 |
| Copy invite + optional share text | Task 2 |
| Acceptance checklist | Task 4 |

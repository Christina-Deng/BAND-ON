const LOCALE_KEY = 'band_on_locale';

const STRINGS = {
  zh: {
    tabBands: '乐队',
    tabPractice: '练习',
    tabCommunity: '社区',
    tabMe: '我的',
    navMe: '账户设置',
    loading: '加载中…',
    loadFailed: '加载失败',
    title: '账户设置',
    lead: '管理昵称、密码与语言偏好',
    profileTitle: '个人资料',
    email: '邮箱',
    nickname: '昵称',
    nicknamePlaceholder: '昵称',
    saveNickname: '保存昵称',
    saving: '保存中…',
    nicknameUpdated: '昵称已更新',
    nicknameRequired: '昵称不能为空',
    saveFailed: '保存失败',
    passwordTitle: '修改密码',
    currentPassword: '当前密码',
    newPassword: '新密码',
    confirmPassword: '确认新密码',
    confirmPlaceholder: '再输入一次新密码',
    updatePassword: '更新密码',
    submitting: '提交中…',
    passwordUpdated: '密码已更新',
    passwordMismatch: '两次输入的新密码不一致',
    passwordFillAll: '请填写全部密码字段',
    passwordFailed: '修改密码失败',
    languageTitle: '语言',
    languageHint: '保存在账户中，登录后各设备同步',
    switchToEn: '切换到 English',
    switchToZh: '切换到中文',
    currentLang: '当前：中文',
    currentLangEn: '当前：English',
    logout: '退出登录',
    switchedZh: '已切换为中文',
    switchedEn: '已切换为 English',
  },
  en: {
    tabBands: 'Bands',
    tabPractice: 'Practice',
    tabCommunity: 'Community',
    tabMe: 'Me',
    navMe: 'Account',
    loading: 'Loading…',
    loadFailed: 'Failed to load',
    title: 'Account settings',
    lead: 'Manage nickname, password, and language',
    profileTitle: 'Profile',
    email: 'Email',
    nickname: 'Nickname',
    nicknamePlaceholder: 'Nickname',
    saveNickname: 'Save nickname',
    saving: 'Saving…',
    nicknameUpdated: 'Nickname updated',
    nicknameRequired: 'Nickname is required',
    saveFailed: 'Save failed',
    passwordTitle: 'Change password',
    currentPassword: 'Current password',
    newPassword: 'New password',
    confirmPassword: 'Confirm new password',
    confirmPlaceholder: 'Enter new password again',
    updatePassword: 'Update password',
    submitting: 'Submitting…',
    passwordUpdated: 'Password updated',
    passwordMismatch: 'New passwords do not match',
    passwordFillAll: 'Please fill in all password fields',
    passwordFailed: 'Failed to change password',
    languageTitle: 'Language',
    languageHint: 'Saved to your account and synced across devices',
    switchToEn: 'Switch to English',
    switchToZh: 'Switch to 中文',
    currentLang: 'Current: 中文',
    currentLangEn: 'Current: English',
    logout: 'Log out',
    switchedZh: 'Switched to 中文',
    switchedEn: 'Switched to English',
  },
};

function normalizeLocale(value) {
  return value === 'en' ? 'en' : 'zh';
}

function getStoredLocale() {
  return normalizeLocale(wx.getStorageSync(LOCALE_KEY));
}

function setStoredLocale(locale) {
  const next = normalizeLocale(locale);
  wx.setStorageSync(LOCALE_KEY, next);
  return next;
}

function t(locale, key) {
  const pack = STRINGS[normalizeLocale(locale)] || STRINGS.zh;
  return pack[key] || STRINGS.zh[key] || key;
}

function buildI18n(locale) {
  const loc = normalizeLocale(locale);
  const pack = STRINGS[loc];
  return {
    locale: loc,
    ...pack,
    languageCurrent: loc === 'zh' ? pack.currentLang : pack.currentLangEn,
    switchLabel: loc === 'zh' ? pack.switchToEn : pack.switchToZh,
  };
}

function applyTabBarLocale(locale) {
  const loc = normalizeLocale(locale);
  const items = [
    { index: 0, text: t(loc, 'tabBands') },
    { index: 1, text: t(loc, 'tabPractice') },
    { index: 2, text: t(loc, 'tabCommunity') },
    { index: 3, text: t(loc, 'tabMe') },
  ];
  items.forEach((item) => {
    try {
      wx.setTabBarItem(item);
    } catch (_) {
      /* ignore when not on tab page */
    }
  });
}

module.exports = {
  getStoredLocale,
  setStoredLocale,
  normalizeLocale,
  t,
  buildI18n,
  applyTabBarLocale,
};

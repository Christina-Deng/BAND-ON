const { getToken, clearToken, setUserId } = require('../../utils/auth');
const { request } = require('../../utils/request');
const {
  getStoredLocale,
  setStoredLocale,
  normalizeLocale,
  buildI18n,
  applyTabBarLocale,
} = require('../../utils/locale');

Page({
  data: {
    loading: false,
    email: '',
    savedDisplayName: '',
    displayName: '',
    profileSaving: false,
    profileError: '',
    profileMessage: '',
    canSaveProfile: false,

    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
    passwordSaving: false,
    passwordError: '',
    passwordMessage: '',

    i18n: buildI18n(getStoredLocale()),
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    this.applyLocale(getStoredLocale());
    this.loadMe();
  },

  applyLocale(locale) {
    const loc = setStoredLocale(locale);
    const i18n = buildI18n(loc);
    this.setData({ i18n });
    applyTabBarLocale(loc);
    wx.setNavigationBarTitle({ title: i18n.navMe });
  },

  async loadMe() {
    this.setData({ loading: true, profileError: '', profileMessage: '' });
    try {
      const data = await request({ url: '/auth/me', method: 'GET' });
      const user = data.user || {};
      if (user.id) setUserId(user.id);
      const locale = normalizeLocale(user.localePreference || getStoredLocale());
      this.applyLocale(locale);
      this.setData({
        email: user.email || '',
        savedDisplayName: user.displayName || '',
        displayName: user.displayName || '',
        canSaveProfile: false,
      });
    } catch (err) {
      wx.showToast({ title: err.message || this.data.i18n.loadFailed, icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onDisplayNameInput(e) {
    const displayName = e.detail.value || '';
    this.setData({
      displayName,
      canSaveProfile: displayName.trim() !== this.data.savedDisplayName,
      profileMessage: '',
      profileError: '',
    });
  },

  async onSaveProfile() {
    const { displayName, savedDisplayName, profileSaving, i18n } = this.data;
    if (profileSaving) return;
    const trimmed = displayName.trim();
    if (!trimmed) {
      this.setData({ profileError: i18n.nicknameRequired });
      return;
    }
    if (trimmed === savedDisplayName) return;

    this.setData({ profileSaving: true, profileError: '', profileMessage: '' });
    try {
      const data = await request({
        url: '/auth/me',
        method: 'PATCH',
        data: { displayName: trimmed },
      });
      const name = (data.user && data.user.displayName) || trimmed;
      this.setData({
        savedDisplayName: name,
        displayName: name,
        canSaveProfile: false,
        profileMessage: i18n.nicknameUpdated,
      });
    } catch (err) {
      this.setData({ profileError: err.message || i18n.saveFailed });
    } finally {
      this.setData({ profileSaving: false });
    }
  },

  onCurrentPassword(e) {
    this.setData({ currentPassword: e.detail.value, passwordError: '', passwordMessage: '' });
  },
  onNewPassword(e) {
    this.setData({ newPassword: e.detail.value, passwordError: '', passwordMessage: '' });
  },
  onConfirmPassword(e) {
    this.setData({ confirmPassword: e.detail.value, passwordError: '', passwordMessage: '' });
  },

  async onChangePassword() {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
      passwordSaving,
      i18n,
    } = this.data;
    if (passwordSaving) return;
    if (!currentPassword || !newPassword || !confirmPassword) {
      this.setData({ passwordError: i18n.passwordFillAll });
      return;
    }
    if (newPassword !== confirmPassword) {
      this.setData({ passwordError: i18n.passwordMismatch });
      return;
    }

    this.setData({ passwordSaving: true, passwordError: '', passwordMessage: '' });
    try {
      await request({
        url: '/auth/change-password',
        method: 'POST',
        data: { currentPassword, newPassword },
      });
      this.setData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
        passwordMessage: i18n.passwordUpdated,
      });
    } catch (err) {
      this.setData({ passwordError: err.message || i18n.passwordFailed });
    } finally {
      this.setData({ passwordSaving: false });
    }
  },

  async onSelectLocale(e) {
    const next = e.currentTarget.dataset.locale;
    if (!next || next === this.data.i18n.locale) return;
    const prev = this.data.i18n.locale;
    const nextI18n = buildI18n(next);
    this.applyLocale(next);
    try {
      await request({
        url: '/auth/me',
        method: 'PATCH',
        data: { localePreference: next },
      });
      wx.showToast({
        title: next === 'zh' ? nextI18n.switchedZh : nextI18n.switchedEn,
        icon: 'none',
      });
    } catch (err) {
      this.applyLocale(prev);
      wx.showToast({ title: err.message || buildI18n(prev).saveFailed, icon: 'none' });
    }
  },

  onLogout() {
    clearToken();
    wx.reLaunch({ url: '/pages/login/index' });
  },
});

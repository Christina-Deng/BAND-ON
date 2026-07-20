const { getToken, clearToken, setUserId } = require('../../utils/auth');
const { request } = require('../../utils/request');

const THEMES = [
  {
    id: 'indigo',
    label: 'Indigo',
    desc: '中性深色 · 靛蓝点缀',
    swatchA: '#131316',
    swatchB: '#6366f1',
  },
  {
    id: 'rock',
    label: 'Rock',
    desc: '红 · 黑 · 白 · 灰',
    swatchA: '#121212',
    swatchB: '#dc2626',
  },
  {
    id: 'light',
    label: 'Day',
    desc: '日间 · 靛蓝点缀',
    swatchA: '#f1f5f9',
    swatchB: '#6366f1',
  },
  {
    id: 'paper',
    label: 'Paper',
    desc: '纸色日间 · 红色点缀',
    swatchA: '#f7f5f2',
    swatchB: '#dc2626',
  },
];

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

    themes: THEMES,
    themeId: 'rock',

    locale: 'zh',
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    this.loadMe();
  },

  async loadMe() {
    this.setData({ loading: true, profileError: '', profileMessage: '' });
    try {
      const data = await request({ url: '/auth/me', method: 'GET' });
      const user = data.user || {};
      if (user.id) setUserId(user.id);
      const themeId = this.normalizeTheme(user.themePreference) || 'rock';
      const locale = user.localePreference === 'en' ? 'en' : 'zh';
      this.setData({
        email: user.email || '',
        savedDisplayName: user.displayName || '',
        displayName: user.displayName || '',
        themeId,
        locale,
        canSaveProfile: false,
      });
    } catch (err) {
      wx.showToast({ title: err.message || '加载失败', icon: 'none' });
    } finally {
      this.setData({ loading: false });
    }
  },

  normalizeTheme(value) {
    if (value === 'amber') return 'paper';
    if (value === 'indigo' || value === 'rock' || value === 'light' || value === 'paper') {
      return value;
    }
    return null;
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
    const { displayName, savedDisplayName, profileSaving } = this.data;
    if (profileSaving) return;
    const trimmed = displayName.trim();
    if (!trimmed) {
      this.setData({ profileError: '昵称不能为空' });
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
        profileMessage: '昵称已更新',
      });
    } catch (err) {
      this.setData({ profileError: err.message || '保存失败' });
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
    const { currentPassword, newPassword, confirmPassword, passwordSaving } = this.data;
    if (passwordSaving) return;
    if (!currentPassword || !newPassword || !confirmPassword) {
      this.setData({ passwordError: '请填写全部密码字段' });
      return;
    }
    if (newPassword !== confirmPassword) {
      this.setData({ passwordError: '两次输入的新密码不一致' });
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
        passwordMessage: '密码已更新',
      });
    } catch (err) {
      this.setData({ passwordError: err.message || '修改密码失败' });
    } finally {
      this.setData({ passwordSaving: false });
    }
  },

  async onSelectTheme(e) {
    const themeId = e.currentTarget.dataset.id;
    if (!themeId || themeId === this.data.themeId) return;
    const prev = this.data.themeId;
    this.setData({ themeId });
    try {
      await request({
        url: '/auth/me',
        method: 'PATCH',
        data: { themePreference: themeId },
      });
      wx.showToast({ title: '外观已保存', icon: 'success' });
    } catch (err) {
      this.setData({ themeId: prev });
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    }
  },

  async onToggleLocale() {
    const next = this.data.locale === 'zh' ? 'en' : 'zh';
    const prev = this.data.locale;
    this.setData({ locale: next });
    try {
      await request({
        url: '/auth/me',
        method: 'PATCH',
        data: { localePreference: next },
      });
      wx.showToast({
        title: next === 'zh' ? '已切换为中文' : 'Switched to English',
        icon: 'none',
      });
    } catch (err) {
      this.setData({ locale: prev });
      wx.showToast({ title: err.message || '保存失败', icon: 'none' });
    }
  },

  onLogout() {
    clearToken();
    wx.reLaunch({ url: '/pages/login/index' });
  },
});

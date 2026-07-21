const { request } = require('../../utils/request');
const { setToken, getToken, setUserId } = require('../../utils/auth');

Page({
  data: {
    mode: 'login', // login | register
    displayName: '',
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

  onSwitchMode(e) {
    const mode = e.currentTarget.dataset.mode;
    if (!mode || mode === this.data.mode) return;
    this.setData({ mode, error: '' });
  },

  onDisplayName(e) {
    this.setData({ displayName: e.detail.value });
  },

  onEmail(e) {
    this.setData({ email: e.detail.value.trim() });
  },

  onPassword(e) {
    this.setData({ password: e.detail.value });
  },

  goAfterAuth() {
    const pending = (wx.getStorageSync('band_on_pending_invite') || '').trim();
    if (pending) {
      wx.navigateTo({
        url: `/pages/band-join/index?code=${encodeURIComponent(pending)}`,
      });
    } else {
      wx.switchTab({ url: '/pages/bands/index' });
    }
  },

  async loginWith(email, password) {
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
    if (data.user && data.user.id) {
      setUserId(data.user.id);
    }
  },

  async onSubmit() {
    const { mode, email, password, displayName, loading } = this.data;
    if (loading) return;

    if (!email || !password) {
      this.setData({ error: '请填写邮箱和密码' });
      return;
    }
    if (mode === 'register' && !displayName.trim()) {
      this.setData({ error: '请填写昵称' });
      return;
    }

    this.setData({ loading: true, error: '' });
    try {
      if (mode === 'register') {
        await request({
          url: '/auth/register',
          method: 'POST',
          data: {
            email,
            password,
            displayName: displayName.trim(),
          },
          auth: false,
        });
      }
      await this.loginWith(email, password);
      this.goAfterAuth();
    } catch (err) {
      this.setData({
        error: err.message || (mode === 'register' ? '注册失败' : '登录失败'),
      });
    } finally {
      this.setData({ loading: false });
    }
  },
});

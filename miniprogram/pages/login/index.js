const { request } = require('../../utils/request');
const { setToken, getToken, setUserId } = require('../../utils/auth');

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
      if (data.user && data.user.id) {
        setUserId(data.user.id);
      }
      const pending = (wx.getStorageSync('band_on_pending_invite') || '').trim();
      if (pending) {
        wx.navigateTo({
          url: `/pages/band-join/index?code=${encodeURIComponent(pending)}`,
        });
      } else {
        wx.switchTab({ url: '/pages/bands/index' });
      }
    } catch (err) {
      this.setData({ error: err.message || '登录失败' });
    } finally {
      this.setData({ loading: false });
    }
  },
});

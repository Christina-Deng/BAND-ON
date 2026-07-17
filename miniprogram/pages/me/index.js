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

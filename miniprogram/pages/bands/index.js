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

  onCreate() {
    wx.navigateTo({ url: '/pages/bands/create/index' });
  },

  onJoin() {
    wx.navigateTo({ url: '/pages/bands/join/index' });
  },

  onBandTap(e) {
    const { id } = e.currentTarget.dataset;
    if (!id) {
      return;
    }
    wx.navigateTo({ url: `/pages/bands/detail/index?id=${id}` });
  },
});

const { getToken } = require('../../utils/auth');
const { request } = require('../../utils/request');
const { setCurrentBandId } = require('../../utils/band');

const PENDING_INVITE_KEY = 'band_on_pending_invite';

Page({
  data: {
    inviteCode: '',
    loading: false,
    error: '',
  },

  onLoad(options) {
    const code = (options.code || options.inviteCode || '').trim();
    if (code) {
      wx.setStorageSync(PENDING_INVITE_KEY, code);
      this.setData({ inviteCode: code });
    }
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    const pending = (wx.getStorageSync(PENDING_INVITE_KEY) || '').trim();
    if (pending && !this.data.inviteCode) {
      this.setData({ inviteCode: pending });
    }
  },

  onInviteCode(e) {
    this.setData({ inviteCode: e.detail.value.trim() });
  },

  async onSubmit() {
    const { inviteCode } = this.data;
    if (!inviteCode) {
      this.setData({ error: '请填写邀请码' });
      return;
    }
    this.setData({ loading: true, error: '' });
    try {
      const data = await request({
        url: '/bands/join',
        method: 'POST',
        data: { inviteCode },
      });
      const band = data.band;
      if (!band || !band.id) {
        throw new Error('加入失败');
      }
      wx.removeStorageSync(PENDING_INVITE_KEY);
      setCurrentBandId(band.id);
      wx.showToast({ title: '已加入', icon: 'success' });
      setTimeout(() => {
        wx.redirectTo({ url: `/pages/band-detail/index?id=${band.id}` });
      }, 400);
    } catch (err) {
      this.setData({ error: err.message || '加入失败' });
    } finally {
      this.setData({ loading: false });
    }
  },
});

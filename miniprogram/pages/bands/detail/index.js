const { request } = require('../../../utils/request');
const { setCurrentBandId } = require('../../../utils/band');

Page({
  data: {
    bandId: '',
    name: '',
    inviteCode: '',
    members: [],
    loading: false,
    error: '',
  },

  onLoad(options) {
    const bandId = options.id || '';
    if (!bandId) {
      this.setData({ error: '缺少乐队 ID' });
      return;
    }
    this.setData({ bandId });
    this.loadBand();
  },

  async loadBand() {
    const { bandId } = this.data;
    this.setData({ loading: true, error: '' });
    try {
      const data = await request({ url: `/bands/${bandId}`, method: 'GET' });
      const band = data.band;
      if (!band) {
        throw new Error('加载失败');
      }
      const members = (band.members || []).map((m) => ({
        displayName: (m.user && m.user.displayName) || '成员',
        instrument: m.instrument || '',
      }));
      this.setData({
        name: band.name || '',
        inviteCode: band.inviteCode || '',
        members,
      });
    } catch (err) {
      this.setData({ error: err.message || '加载失败' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onCopyInviteCode() {
    const { inviteCode } = this.data;
    if (!inviteCode) {
      return;
    }
    wx.setClipboardData({
      data: inviteCode,
      success() {
        wx.showToast({ title: '已复制邀请码', icon: 'success' });
      },
    });
  },

  onGoPractice() {
    const { bandId } = this.data;
    if (!bandId) {
      return;
    }
    setCurrentBandId(bandId);
    wx.switchTab({ url: '/pages/practice/index' });
  },
});

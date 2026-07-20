const { request } = require('../../utils/request');
const { setCurrentBandId } = require('../../utils/band');
const { getUserId, setUserId } = require('../../utils/auth');
const { getInstrumentLabel } = require('../../utils/music');

Page({
  data: {
    bandId: '',
    name: '',
    inviteCode: '',
    members: [],
    myProfileComplete: false,
    mySkillLevel: 0,
    myInstrumentLabel: '',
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
  },

  onShow() {
    if (this.data.bandId) {
      this.loadBand();
    }
  },

  async ensureUserId() {
    let userId = getUserId();
    if (userId) return userId;
    try {
      const me = await request({ url: '/auth/me' });
      userId = me.user && me.user.id;
      if (userId) setUserId(userId);
    } catch (_) {
      /* ignore */
    }
    return userId || '';
  },

  async loadBand() {
    const { bandId } = this.data;
    this.setData({ loading: true, error: '' });
    try {
      const userId = await this.ensureUserId();
      const data = await request({ url: `/bands/${bandId}`, method: 'GET' });
      const band = data.band;
      if (!band) {
        throw new Error('加载失败');
      }
      const members = (band.members || []).map((m) => ({
        userId: m.user && m.user.id,
        displayName: (m.user && m.user.displayName) || '成员',
        instrumentLabel: getInstrumentLabel(m.instrument),
        skillLevel: m.skillLevel || 1,
        hasProfile: Boolean(m.questionnaireAnswers),
        isMe: userId && m.user && m.user.id === userId,
      }));
      const me = members.find((m) => m.isMe);
      this.setData({
        name: band.name || '',
        inviteCode: band.inviteCode || '',
        members,
        myProfileComplete: Boolean(me && me.hasProfile),
        mySkillLevel: me ? me.skillLevel : 0,
        myInstrumentLabel: me ? me.instrumentLabel : '',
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

  onEditProfile() {
    const { bandId } = this.data;
    if (!bandId) return;
    wx.navigateTo({ url: `/pages/band-profile/index?bandId=${bandId}` });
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

const { request } = require('../../utils/request');
const { setCurrentBandId, clearCurrentBandId, getCurrentBandId } = require('../../utils/band');
const { getUserId, setUserId } = require('../../utils/auth');
const { getInstrumentLabel, formatStylePreferences, PLAYING_EXPERIENCE } = require('../../utils/music');

Page({
  data: {
    bandId: '',
    name: '',
    inviteCode: '',
    styleLine: '',
    members: [],
    myProfileComplete: false,
    loading: false,
    error: '',
    leaving: false,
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
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage'],
    });
  },

  onShareAppMessage() {
    const { name, inviteCode } = this.data;
    const code = inviteCode || '';
    return {
      title: name ? `邀请你加入乐队「${name}」` : '邀请你加入乐队',
      path: `/pages/band-join/index?code=${encodeURIComponent(code)}`,
    };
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
      const members = (band.members || []).map((m) => {
        const answers = m.questionnaireAnswers;
        const exp = answers && answers.playingExperience;
        const expFound = exp ? PLAYING_EXPERIENCE.find((e) => e.value === exp) : null;
        const styleIds = (answers && answers.stylePreferences) || [];
        const skill = m.skillLevel || 1;
        return {
          userId: m.user && m.user.id,
          displayName: (m.user && m.user.displayName) || '成员',
          instrumentLabel: getInstrumentLabel(m.instrument),
          skillLevel: skill,
          starsFilled: '★'.repeat(skill),
          starsEmpty: '★'.repeat(Math.max(0, 5 - skill)),
          hasProfile: Boolean(answers),
          isMe: Boolean(userId && m.user && m.user.id === userId),
          experienceLabel: expFound ? expFound.label : '',
          stylesLabel: formatStylePreferences(styleIds),
        };
      });
      const me = members.find((m) => m.isMe);
      this.setData({
        name: band.name || '',
        inviteCode: band.inviteCode || '',
        styleLine: formatStylePreferences(band.stylePreferences || []),
        members,
        myProfileComplete: Boolean(me && me.hasProfile),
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

  onEditBand() {
    const { bandId } = this.data;
    if (!bandId) return;
    wx.navigateTo({ url: `/pages/band-edit/index?id=${bandId}` });
  },

  onEditProfile() {
    const { bandId } = this.data;
    if (!bandId) return;
    wx.navigateTo({ url: `/pages/band-profile/index?bandId=${bandId}` });
  },

  onLeaveBand() {
    const { bandId, name, leaving } = this.data;
    if (!bandId || leaving) return;
    wx.showModal({
      title: '退出乐队',
      content: `确定退出「${name || '该乐队'}」吗？若你是最后一人，乐队会被解散。`,
      confirmText: '退出',
      confirmColor: '#dc2626',
      success: async (res) => {
        if (!res.confirm) return;
        this.setData({ leaving: true });
        try {
          const result = await request({
            url: `/bands/${bandId}/members/me`,
            method: 'DELETE',
          });
          if (getCurrentBandId() === bandId) {
            clearCurrentBandId();
          }
          wx.showToast({
            title: (result && result.message) || '已退出',
            icon: 'none',
          });
          setTimeout(() => {
            wx.switchTab({ url: '/pages/bands/index' });
          }, 500);
        } catch (err) {
          wx.showToast({ title: err.message || '退出失败', icon: 'none' });
        } finally {
          this.setData({ leaving: false });
        }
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

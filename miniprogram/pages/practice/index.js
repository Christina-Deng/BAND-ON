const { getToken } = require('../../utils/auth');
const { request } = require('../../utils/request');
const { getCurrentBandId, setCurrentBandId } = require('../../utils/band');

Page({
  data: {
    bands: [],
    bandNames: [],
    bandIndex: 0,
    bandId: '',
    durationMinutes: '',
    note: '',
    members: [],
    personalStats: null,
    loading: false,
    submitting: false,
    empty: false,
    error: '',
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    this.loadPage();
  },

  async loadPage() {
    this.setData({ loading: true, error: '' });
    try {
      const data = await request({ url: '/bands/me' });
      const bands = (data.bands || []).map((b) => ({
        id: b.id,
        name: b.name,
      }));

      if (bands.length === 0) {
        this.setData({
          bands: [],
          bandNames: [],
          bandId: '',
          empty: true,
          members: [],
          personalStats: null,
        });
        return;
      }

      const storedId = getCurrentBandId();
      let bandIndex = bands.findIndex((b) => b.id === storedId);
      if (bandIndex < 0) {
        bandIndex = 0;
      }
      const bandId = bands[bandIndex].id;
      setCurrentBandId(bandId);

      this.setData({
        bands,
        bandNames: bands.map((b) => b.name),
        bandIndex,
        bandId,
        empty: false,
      });
      await this.loadPracticeData(bandId);
    } catch (err) {
      this.setData({ error: err.message || '加载失败' });
    } finally {
      this.setData({ loading: false });
    }
  },

  async loadPracticeData(bandId) {
    if (!bandId) {
      return;
    }
    try {
      const [todayData, statsData] = await Promise.all([
        request({ url: `/practices/today?bandId=${encodeURIComponent(bandId)}` }),
        request({ url: `/practices/stats?bandId=${encodeURIComponent(bandId)}` }),
      ]);
      this.setData({
        members: todayData.members || [],
        personalStats: (statsData.stats && statsData.stats.personal) || null,
        error: '',
      });
    } catch (err) {
      this.setData({ error: err.message || '加载练习数据失败' });
    }
  },

  onBandChange(e) {
    const bandIndex = Number(e.detail.value);
    const band = this.data.bands[bandIndex];
    if (!band) {
      return;
    }
    setCurrentBandId(band.id);
    this.setData({ bandIndex, bandId: band.id });
    this.loadPracticeData(band.id);
  },

  onDurationInput(e) {
    this.setData({ durationMinutes: e.detail.value });
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value });
  },

  async onSubmit() {
    const { bandId, durationMinutes, note, submitting } = this.data;
    if (submitting) {
      return;
    }

    const minutes = Number(durationMinutes);
    if (!bandId || !minutes || minutes < 1) {
      wx.showToast({ title: '请填写练习时长', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    try {
      const payload = { bandId, durationMinutes: minutes };
      if (note && note.trim()) {
        payload.note = note.trim();
      }
      await request({
        url: '/practices',
        method: 'POST',
        data: payload,
      });
      wx.showToast({ title: '打卡成功', icon: 'success' });
      this.setData({ note: '' });
      await this.loadPracticeData(bandId);
    } catch (err) {
      wx.showToast({
        title: err.message || '打卡失败',
        icon: 'none',
        duration: 2500,
      });
    } finally {
      this.setData({ submitting: false });
    }
  },

  onGoCreate() {
    wx.navigateTo({ url: '/pages/bands/create/index' });
  },

  onGoJoin() {
    wx.navigateTo({ url: '/pages/bands/join/index' });
  },
});

const { getToken } = require('../../utils/auth');
const { request } = require('../../utils/request');
const { POST_TYPES } = require('../../utils/community');

Page({
  data: {
    types: POST_TYPES,
    typeIndex: 0,
    type: 'ANNOUNCEMENT',
    title: '',
    body: '',
    eventDate: '',
    eventTime: '',
    location: '',
    budgetNote: '',
    showBudget: false,
    submitting: false,
    error: '',
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
    }
  },

  onTypeChange(e) {
    const typeIndex = Number(e.detail.value);
    const typeItem = this.data.types[typeIndex];
    if (!typeItem) return;
    this.setData({
      typeIndex,
      type: typeItem.value,
      showBudget: typeItem.value === 'GIG_REQUEST',
    });
  },

  onTitle(e) {
    this.setData({ title: e.detail.value });
  },
  onBody(e) {
    this.setData({ body: e.detail.value });
  },
  onLocation(e) {
    this.setData({ location: e.detail.value });
  },
  onBudget(e) {
    this.setData({ budgetNote: e.detail.value });
  },
  onEventDate(e) {
    this.setData({ eventDate: e.detail.value });
  },
  onEventTime(e) {
    this.setData({ eventTime: e.detail.value });
  },

  buildEventAt() {
    const { eventDate, eventTime } = this.data;
    if (!eventDate) return null;
    const time = eventTime || '00:00';
    const d = new Date(`${eventDate}T${time}:00`);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
  },

  async onSubmit() {
    const { type, title, body, location, budgetNote, showBudget, submitting } = this.data;
    if (submitting) return;
    if (!title.trim() || !body.trim()) {
      this.setData({ error: '请填写标题和正文' });
      return;
    }

    this.setData({ submitting: true, error: '' });
    try {
      const payload = {
        type,
        title: title.trim(),
        body: body.trim(),
        eventAt: this.buildEventAt(),
        location: location.trim() || null,
        budgetNote: showBudget && budgetNote.trim() ? budgetNote.trim() : null,
      };
      const data = await request({
        url: '/community/posts',
        method: 'POST',
        data: payload,
      });
      const id = data.post && data.post.id;
      wx.showToast({ title: '已发布', icon: 'success' });
      setTimeout(() => {
        if (id) {
          wx.redirectTo({ url: `/pages/community-detail/index?id=${id}` });
        } else {
          wx.navigateBack();
        }
      }, 400);
    } catch (err) {
      this.setData({ error: err.message || '发布失败' });
    } finally {
      this.setData({ submitting: false });
    }
  },
});

const { request } = require('../../../utils/request');
const { setCurrentBandId } = require('../../../utils/band');

Page({
  data: {
    name: '',
    loading: false,
    error: '',
  },

  onName(e) {
    this.setData({ name: e.detail.value.trim() });
  },

  async onSubmit() {
    const { name } = this.data;
    if (!name) {
      this.setData({ error: '请填写乐队名称' });
      return;
    }
    this.setData({ loading: true, error: '' });
    try {
      const data = await request({
        url: '/bands',
        method: 'POST',
        data: { name, stylePreferences: [] },
      });
      const band = data.band;
      if (!band || !band.id) {
        throw new Error('创建失败');
      }
      setCurrentBandId(band.id);
      wx.redirectTo({ url: `/pages/bands/detail/index?id=${band.id}` });
    } catch (err) {
      this.setData({ error: err.message || '创建失败' });
    } finally {
      this.setData({ loading: false });
    }
  },
});

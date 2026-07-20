const { request } = require('../../../utils/request');
const { setCurrentBandId } = require('../../../utils/band');

Page({
  data: {
    inviteCode: '',
    loading: false,
    error: '',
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
      setCurrentBandId(band.id);
      wx.navigateBack();
    } catch (err) {
      this.setData({ error: err.message || '加入失败' });
    } finally {
      this.setData({ loading: false });
    }
  },
});

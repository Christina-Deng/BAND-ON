const { request } = require('../../utils/request');
const { MUSIC_STYLES } = require('../../utils/music');

Page({
  data: {
    bandId: '',
    name: '',
    styles: [],
    loading: false,
    saving: false,
    error: '',
  },

  onLoad(options) {
    const bandId = options.id || '';
    if (!bandId) {
      this.setData({ error: '缺少乐队 ID' });
      return;
    }
    this.setData({ bandId });
    this.loadBand(bandId);
  },

  async loadBand(bandId) {
    this.setData({ loading: true, error: '' });
    try {
      const data = await request({ url: `/bands/${bandId}` });
      const band = data.band;
      const selected = band.stylePreferences || [];
      this.setData({
        name: band.name || '',
        styles: MUSIC_STYLES.map((s) => ({
          ...s,
          checked: selected.indexOf(s.id) >= 0,
        })),
      });
    } catch (err) {
      this.setData({ error: err.message || '加载失败' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onName(e) {
    this.setData({ name: e.detail.value });
  },

  onToggleStyle(e) {
    const { id } = e.currentTarget.dataset;
    const styles = this.data.styles.map((s) =>
      s.id === id ? { ...s, checked: !s.checked } : s,
    );
    this.setData({ styles });
  },

  async onSubmit() {
    const { bandId, name, styles, saving } = this.data;
    if (saving) return;
    const trimmed = (name || '').trim();
    if (!trimmed) {
      this.setData({ error: '请填写乐队名称' });
      return;
    }
    this.setData({ saving: true, error: '' });
    try {
      await request({
        url: `/bands/${bandId}`,
        method: 'PATCH',
        data: {
          name: trimmed,
          stylePreferences: styles.filter((s) => s.checked).map((s) => s.id),
        },
      });
      wx.showToast({ title: '已保存', icon: 'success' });
      setTimeout(() => wx.navigateBack({ delta: 1 }), 400);
    } catch (err) {
      this.setData({ error: err.message || '保存失败' });
    } finally {
      this.setData({ saving: false });
    }
  },
});

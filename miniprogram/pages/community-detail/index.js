const { getToken } = require('../../utils/auth');
const { request } = require('../../utils/request');
const { mapPostDetail } = require('../../utils/community');

Page({
  data: {
    id: '',
    post: null,
    loading: false,
    error: '',
  },

  onLoad(options) {
    const id = options.id || '';
    if (!id) {
      this.setData({ error: '缺少帖子 ID' });
      return;
    }
    this.setData({ id });
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    if (this.data.id) {
      this.loadPost();
    }
  },

  async loadPost() {
    const { id } = this.data;
    this.setData({ loading: true, error: '' });
    try {
      const data = await request({ url: `/community/posts/${id}`, method: 'GET' });
      if (!data.post) {
        throw new Error('帖子不存在');
      }
      this.setData({ post: mapPostDetail(data.post) });
    } catch (err) {
      this.setData({ error: err.message || '加载失败', post: null });
    } finally {
      this.setData({ loading: false });
    }
  },
});

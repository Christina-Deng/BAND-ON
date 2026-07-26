const { getToken } = require('../../utils/auth');
const { request } = require('../../utils/request');
const { FILTERS, mapPostSummary } = require('../../utils/community');

Page({
  data: {
    filters: FILTERS,
    filterIndex: 0,
    filterType: '',
    posts: [],
    loading: false,
    error: '',
    empty: false,
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    this.loadPosts();
  },

  async loadPosts() {
    this.setData({ loading: true, error: '' });
    try {
      const { filterType } = this.data;
      let url = '/community/posts?sort=upcoming';
      if (filterType) {
        url += `&type=${encodeURIComponent(filterType)}`;
      }
      const data = await request({ url, method: 'GET' });
      const posts = (data.posts || []).map(mapPostSummary);
      this.setData({
        posts,
        empty: posts.length === 0,
      });
    } catch (err) {
      this.setData({ error: err.message || '加载失败', posts: [], empty: false });
    } finally {
      this.setData({ loading: false });
    }
  },

  onFilterTap(e) {
    const index = Number(e.currentTarget.dataset.index);
    const filter = this.data.filters[index];
    if (!filter) return;
    this.setData({
      filterIndex: index,
      filterType: filter.value,
    });
    this.loadPosts();
  },

  onPostTap(e) {
    const { id } = e.currentTarget.dataset;
    if (!id) return;
    wx.navigateTo({ url: `/pages/community-detail/index?id=${id}` });
  },

  onCreate() {
    wx.navigateTo({ url: '/pages/community-new/index' });
  },

  onGear() {
    wx.navigateTo({ url: '/pages/gear/index' });
  },
});

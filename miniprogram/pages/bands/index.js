const { getToken } = require('../../utils/auth');

Page({
  data: {
    title: '乐队',
    bands: [],
    loading: false,
    error: '',
    empty: false,
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
  },
});

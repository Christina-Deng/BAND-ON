const { getToken } = require('../../utils/auth');

Page({
  data: {
    posts: [
      { id: '1', title: '周末 Livehouse 拼场', typeLabel: '演出通告', author: 'Demo' },
      { id: '2', title: '缺一名贝斯手（流行）', typeLabel: '乐队征集', author: 'Demo' },
      { id: '3', title: '校园活动找乐队报价', typeLabel: '演出需求', author: 'Demo' },
    ],
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
  },
});

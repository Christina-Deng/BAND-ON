const { getToken } = require('../../utils/auth');

Page({
  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
  },
});

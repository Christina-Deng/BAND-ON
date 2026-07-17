const { getToken } = require('./utils/auth');

App({
  onLaunch() {
    // Token presence is checked by pages; login is the only non-tab entry.
    this.globalData = {
      hasToken: !!getToken(),
    };
  },
});

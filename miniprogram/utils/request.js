const { API_BASE_URL } = require('./config');
const { getToken, clearToken } = require('./auth');

function request({ url, method = 'GET', data, auth = true }) {
  const header = {
    'content-type': 'application/json',
    'X-Practice-Timezone': 'Asia/Shanghai',
  };
  if (auth) {
    const token = getToken();
    if (token) {
      header.Authorization = `Bearer ${token}`;
    }
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: `${API_BASE_URL}${url}`,
      method,
      data,
      header,
      success(res) {
        if (res.statusCode === 401 && auth) {
          clearToken();
          wx.reLaunch({ url: '/pages/login/index' });
          reject(new Error('未登录'));
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
          return;
        }
        const message =
          (res.data && res.data.error && res.data.error.message) ||
          '请求失败';
        reject(new Error(message));
      },
      fail(err) {
        const detail = (err && err.errMsg) || '';
        reject(
          new Error(
            `连不上服务器（${API_BASE_URL}）${detail ? '：' + detail : ''}。请确认 backend 已启动，并勾选「不校验合法域名」`,
          ),
        );
      },
    });
  });
}

module.exports = {
  request,
};

const { API_BASE_URL } = require('./config');
const { getToken, clearToken } = require('./auth');

function resolveMediaUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

function uploadPractice({ bandId, durationMinutes, note, filePath, fileName }) {
  const token = getToken();
  const formData = {
    bandId: String(bandId),
    durationMinutes: String(durationMinutes),
  };
  if (note && String(note).trim()) {
    formData.note = String(note).trim();
  }

  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: `${API_BASE_URL}/practices`,
      filePath,
      name: 'audio',
      formData,
      header: {
        Authorization: token ? `Bearer ${token}` : '',
        'X-Practice-Timezone': 'Asia/Shanghai',
      },
      success(res) {
        let body = res.data;
        if (typeof body === 'string') {
          try {
            body = JSON.parse(body);
          } catch (_) {
            body = {};
          }
        }
        if (res.statusCode === 401) {
          clearToken();
          wx.reLaunch({ url: '/pages/login/index' });
          reject(new Error('未登录'));
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(body);
          return;
        }
        const message =
          (body && body.error && body.error.message) ||
          '上传失败';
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

function isAllowedAudioName(name) {
  if (!name) return false;
  const lower = String(name).toLowerCase();
  return lower.endsWith('.mp3') || lower.endsWith('.wav');
}

module.exports = {
  resolveMediaUrl,
  uploadPractice,
  isAllowedAudioName,
};

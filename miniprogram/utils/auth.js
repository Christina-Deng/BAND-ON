const TOKEN_KEY = 'band_on_token';
const USER_ID_KEY = 'band_on_user_id';

function getToken() {
  return wx.getStorageSync(TOKEN_KEY) || '';
}

function setToken(token) {
  wx.setStorageSync(TOKEN_KEY, token);
}

function clearToken() {
  wx.removeStorageSync(TOKEN_KEY);
  wx.removeStorageSync(USER_ID_KEY);
}

function getUserId() {
  return wx.getStorageSync(USER_ID_KEY) || '';
}

function setUserId(userId) {
  wx.setStorageSync(USER_ID_KEY, userId || '');
}

module.exports = {
  getToken,
  setToken,
  clearToken,
  getUserId,
  setUserId,
};

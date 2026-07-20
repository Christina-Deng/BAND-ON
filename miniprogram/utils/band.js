const KEY = 'current_band_id';

function getCurrentBandId() {
  return wx.getStorageSync(KEY) || '';
}

function setCurrentBandId(id) {
  wx.setStorageSync(KEY, id || '');
}

function clearCurrentBandId() {
  wx.removeStorageSync(KEY);
}

module.exports = {
  getCurrentBandId,
  setCurrentBandId,
  clearCurrentBandId,
};

const KEY = 'current_band_id';

function getCurrentBandId() {
  return wx.getStorageSync(KEY) || '';
}

function setCurrentBandId(id) {
  wx.setStorageSync(KEY, id || '');
}

module.exports = {
  getCurrentBandId,
  setCurrentBandId,
};

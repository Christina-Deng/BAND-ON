const { getToken } = require('./utils/auth');

const FONTS = [
  {
    family: 'Bebas Neue',
    source: 'url("/assets/fonts/BebasNeue-Regular.ttf")',
  },
  {
    family: 'DM Sans',
    source: 'url("/assets/fonts/DMSans-Regular.ttf")',
    desc: { weight: '400' },
  },
  {
    family: 'DM Sans',
    source: 'url("/assets/fonts/DMSans-Medium.ttf")',
    desc: { weight: '500' },
  },
  {
    family: 'DM Sans',
    source: 'url("/assets/fonts/DMSans-Bold.ttf")',
    desc: { weight: '700' },
  },
];

function loadAppFonts() {
  FONTS.forEach((font) => {
    wx.loadFontFace({
      global: true,
      family: font.family,
      source: font.source,
      desc: font.desc,
      fail(err) {
        console.warn('loadFontFace failed', font.family, err);
      },
    });
  });
}

App({
  onLaunch() {
    loadAppFonts();
    this.globalData = {
      hasToken: !!getToken(),
    };
  },
});

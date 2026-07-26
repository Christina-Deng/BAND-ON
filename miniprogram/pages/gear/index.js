const ITEMS = [
  {
    id: 'strings',
    icon: '🎸',
    name: '吉他弦（一套）',
    tier: '国产入门 – 达达里奥 / Elixir',
    price: '¥45 – ¥128',
  },
  {
    id: 'picks',
    icon: '🎵',
    name: '拨片',
    tier: '赛璐珞 – Tortex 常用款',
    price: '¥12 – ¥38 / 套',
  },
  {
    id: 'sticks',
    icon: '🥁',
    name: '鼓棒（一副）',
    tier: '练习款 – Vic Firth 等',
    price: '¥28 – ¥98',
  },
  {
    id: 'pad',
    icon: '🔇',
    name: '练习哑鼓垫',
    tier: '8–12 寸常规款',
    price: '¥128 – ¥298',
  },
  {
    id: 'cables',
    icon: '🔌',
    name: '乐器音频线',
    tier: '3–6 m，无氧铜芯',
    price: '¥68 – ¥198',
  },
  {
    id: 'tuner',
    icon: '🎼',
    name: '夹式调音器',
    tier: '吉他 / 贝斯通用',
    price: '¥79 – ¥168',
  },
];

Page({
  data: {
    items: ITEMS,
  },

  onCta() {
    wx.showToast({ title: '商城筹备中，敬请期待！', icon: 'none' });
  },

  onBack() {
    wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/community/index' }) });
  },
});

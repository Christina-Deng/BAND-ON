const INSTRUMENTS = [
  { value: 'GUITAR', label: '吉他' },
  { value: 'BASS', label: '贝斯' },
  { value: 'DRUMS', label: '鼓' },
  { value: 'VOCALS', label: '主唱' },
  { value: 'KEYBOARD', label: '键盘' },
  { value: 'OTHER', label: '其他' },
];

const PLAYING_EXPERIENCE = [
  { value: '<1', label: '新手（不到 1 年）' },
  { value: '1-3', label: '1–3 年' },
  { value: '3-5', label: '3–5 年' },
  { value: '5+', label: '5 年以上' },
];

const MUSIC_STYLES = [
  { id: 'rock', label: '摇滚' },
  { id: 'pop', label: '流行' },
  { id: 'indie', label: '独立' },
  { id: 'folk', label: '民谣' },
  { id: 'punk', label: '朋克' },
  { id: 'postpunk', label: '后朋' },
  { id: 'hardcore', label: '硬核' },
  { id: 'emo', label: 'Emo' },
  { id: 'grunge', label: 'Grunge' },
  { id: 'mathrock', label: '数摇' },
  { id: 'postrock', label: '后摇' },
  { id: 'prog', label: '前卫摇滚' },
  { id: 'shoegaze', label: '自赏' },
  { id: 'metal', label: '金属' },
  { id: 'deathcore', label: '死旋 / 死核' },
  { id: 'blues', label: '蓝调' },
  { id: 'funk', label: '放克' },
  { id: 'jazz', label: '爵士' },
  { id: 'rnb', label: 'R&B / Soul' },
  { id: 'reggae', label: '雷鬼' },
  { id: 'acg', label: 'ACG（动漫/游戏）' },
  { id: 'electronic', label: '电子' },
  { id: 'country', label: '乡村' },
  { id: 'classical', label: '古典 / 融合' },
  { id: 'world', label: '世界音乐' },
];

const SKILL_QUESTIONS = {
  GUITAR: [
    '开放和弦与稳定扫弦/分解',
    '横按和弦与流畅转换',
    '五声音阶或主音 solo 即兴',
    '推弦、闷音、滑音等 articulation',
    '视谱或准确跟 Tab/谱',
  ],
  BASS: [
    '根音跟弹与基本 groove',
    '音阶把位与跨弦移动',
    '切分、加花与 ghost note',
    '指弹与拨片技法',
    '视谱或准确跟谱',
  ],
  DRUMS: [
    '基本四拍 / 常见 rock-pop 节奏型',
    '军鼓技法与滚奏控制',
    '手脚分离（踩镲 + 底鼓独立）',
    '复合拍与切分节奏',
    '动态控制与段落 fill',
  ],
  VOCALS: [
    '音准稳定、少跑调',
    '气息支撑与长句控制',
    '真假声 / 混声转换',
    '和声叠唱与双声部',
    '话筒技巧与舞台表现',
  ],
  KEYBOARD: [
    '三和弦及基本分解伴奏',
    '左右手独立与常见 comping 型',
    '大小调音阶与简单即兴',
    '延音踏板与触键力度控制',
    '视谱或准确跟谱',
  ],
  OTHER: [
    '基本音色与正确演奏姿势',
    '节奏稳定、能跟 band',
    '完整演奏简单曲目',
    '本乐器基础技法',
    '视谱或跟谱',
  ],
};

function getInstrumentLabel(value) {
  const found = INSTRUMENTS.find((i) => i.value === value);
  return found ? found.label : value || '';
}

function getSkillQuestions(instrument) {
  return SKILL_QUESTIONS[instrument] || SKILL_QUESTIONS.OTHER;
}

function formatStylePreferences(ids) {
  if (!ids || !ids.length) return '';
  return ids
    .map((id) => {
      const found = MUSIC_STYLES.find((s) => s.id === id);
      return found ? found.label : id;
    })
    .join('、');
}

module.exports = {
  INSTRUMENTS,
  PLAYING_EXPERIENCE,
  MUSIC_STYLES,
  getInstrumentLabel,
  getSkillQuestions,
  formatStylePreferences,
};

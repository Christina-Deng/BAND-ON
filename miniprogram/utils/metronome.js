const CLICK_ACCENT = '/assets/clicks/click-accent.wav';
const CLICK_NORMAL = '/assets/clicks/click-normal.wav';

const TIME_SIGNATURES = [
  { beats: 2, label: '2/4' },
  { beats: 3, label: '3/4' },
  { beats: 4, label: '4/4' },
  { beats: 6, label: '6/8' },
];

function createClickPlayers() {
  const accent = wx.createInnerAudioContext();
  accent.src = CLICK_ACCENT;
  accent.obeyMuteSwitch = false;
  const normal = wx.createInnerAudioContext();
  normal.src = CLICK_NORMAL;
  normal.obeyMuteSwitch = false;
  return { accent, normal };
}

function destroyClickPlayers(players) {
  if (!players) return;
  try {
    players.accent.destroy();
  } catch (_) {
    /* ignore */
  }
  try {
    players.normal.destroy();
  } catch (_) {
    /* ignore */
  }
}

function playClick(players, accent) {
  if (!players) return;
  const ctx = accent ? players.accent : players.normal;
  try {
    ctx.stop();
    ctx.seek(0);
    ctx.play();
  } catch (_) {
    try {
      ctx.play();
    } catch (__) {
      /* ignore */
    }
  }
}

module.exports = {
  TIME_SIGNATURES,
  createClickPlayers,
  destroyClickPlayers,
  playClick,
};

const { getToken } = require('../../utils/auth');
const { request } = require('../../utils/request');
const { getCurrentBandId, setCurrentBandId } = require('../../utils/band');
const { resolveMediaUrl, uploadPractice, isAllowedAudioName } = require('../../utils/upload');
const {
  TIME_SIGNATURES,
  createClickPlayers,
  destroyClickPlayers,
  playClick,
} = require('../../utils/metronome');
const {
  detectPitch,
  frequencyToNote,
  GUITAR_STRINGS,
  BASS_STRINGS,
  nearestTuningString,
  pcm16ToFloat32,
} = require('../../utils/pitch');

const TUNER_SAMPLE_RATE = 44100;

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function daysInMonth(month) {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

function mondayOffset(year, month) {
  const weekday = new Date(year, month - 1, 1).getDay();
  return weekday === 0 ? 6 : weekday - 1;
}

function buildCalendarCells(month, activeDateSet, selectedDate) {
  const [year, mon] = month.split('-').map(Number);
  const days = daysInMonth(month);
  const blanks = mondayOffset(year, mon);
  const cells = [];
  for (let i = 0; i < blanks; i += 1) {
    cells.push({ key: `b${i}`, blank: true });
  }
  for (let day = 1; day <= days; day += 1) {
    const dateStr = `${month}-${String(day).padStart(2, '0')}`;
    cells.push({
      key: dateStr,
      blank: false,
      day,
      dateStr,
      hasLog: activeDateSet.has(dateStr),
      selected: selectedDate === dateStr,
    });
  }
  return cells;
}

function toDateKey(raw) {
  if (!raw) return '';
  if (typeof raw === 'string') return raw.slice(0, 10);
  return '';
}

function mapLog(p, idx) {
  const audioUrl = p.audioUrl || '';
  return {
    key: `${toDateKey(p.date)}-${idx}-${(p.user && p.user.id) || idx}`,
    displayName: (p.user && p.user.displayName) || '成员',
    durationMinutes: p.durationMinutes || 0,
    note: p.note || '',
    audioUrl,
    playUrl: resolveMediaUrl(audioUrl),
  };
}

Page({
  data: {
    bands: [],
    bandNames: [],
    bandIndex: 0,
    bandId: '',
    durationMinutes: '',
    note: '',
    audioPath: '',
    audioName: '',
    recording: false,
    playingKey: '',
    members: [],
    personalStats: null,
    month: currentMonth(),
    weekdays: WEEKDAYS,
    calendarCells: [],
    monthPractices: [],
    selectedDate: '',
    selectedLogs: [],
    loading: false,
    submitting: false,
    empty: false,
    error: '',

    // practice tools
    toolsOpen: false,
    toolsTab: 'metronome', // metronome | tuner
    bpm: 100,
    beatsPerBar: 4,
    timeSignatures: TIME_SIGNATURES,
    metroRunning: false,
    currentBeat: 0,
    beatDots: [0, 1, 2, 3],

    tunerState: 'idle', // idle | listening | error
    tunerError: '',
    noteName: '—',
    noteHz: '',
    noteCents: 0,
    needlePercent: 50,
    inTune: false,
    nearestLabel: '',
    guitarStrings: GUITAR_STRINGS,
    bassStrings: BASS_STRINGS,
    referenceHz: null,
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    this.loadPage();
  },

  onHide() {
    this.stopAudio();
    this.stopMetronome();
    this.stopTuner();
    this.stopCheckInRecording(false);
  },

  onUnload() {
    this.stopAudio();
    this.stopMetronome();
    this.stopTuner();
    this.stopCheckInRecording(false);
    destroyClickPlayers(this._clickPlayers);
    this._clickPlayers = null;
  },

  stopAudio() {
    if (this._audio) {
      try {
        this._audio.stop();
        this._audio.destroy();
      } catch (_) {
        /* ignore */
      }
      this._audio = null;
    }
    if (this.data.playingKey) {
      this.setData({ playingKey: '' });
    }
  },

  ensureClickPlayers() {
    if (!this._clickPlayers) {
      this._clickPlayers = createClickPlayers();
    }
    return this._clickPlayers;
  },

  rebuildBeatDots(beatsPerBar, currentBeat) {
    const beatDots = [];
    for (let i = 0; i < beatsPerBar; i += 1) {
      beatDots.push(i);
    }
    this.setData({ beatDots, currentBeat });
  },

  openTools(e) {
    const tab = (e && e.currentTarget && e.currentTarget.dataset.tab) || 'metronome';
    this.setData({ toolsOpen: true, toolsTab: tab });
    if (tab === 'metronome') {
      this.stopTuner();
    } else {
      this.stopMetronome();
    }
  },

  closeTools() {
    this.setData({ toolsOpen: false });
    this.stopMetronome();
    this.stopTuner();
  },

  onToolsTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (!tab || tab === this.data.toolsTab) return;
    this.setData({ toolsTab: tab });
    if (tab === 'metronome') {
      this.stopTuner();
    } else {
      this.stopMetronome();
    }
  },

  onBpmDelta(e) {
    const delta = Number(e.currentTarget.dataset.delta) || 0;
    const bpm = Math.min(240, Math.max(40, this.data.bpm + delta));
    this.setData({ bpm });
    if (this.data.metroRunning) {
      this.restartMetronomeTimer();
    }
  },

  onBpmChanging(e) {
    const bpm = Number(e.detail.value);
    this.setData({ bpm });
  },

  onBpmChange(e) {
    const bpm = Number(e.detail.value);
    this.setData({ bpm });
    if (this.data.metroRunning) {
      this.restartMetronomeTimer();
    }
  },

  onSelectSignature(e) {
    const beats = Number(e.currentTarget.dataset.beats);
    if (!beats) return;
    this._beatIndex = 0;
    this.setData({ beatsPerBar: beats, currentBeat: 0 });
    this.rebuildBeatDots(beats, 0);
    if (this.data.metroRunning) {
      this.restartMetronomeTimer();
    }
  },

  restartMetronomeTimer() {
    if (this._metroTimer) {
      clearInterval(this._metroTimer);
      this._metroTimer = null;
    }
    if (!this.data.metroRunning) return;
    const ms = Math.max(50, Math.round(60000 / this.data.bpm));
    this._metroTimer = setInterval(() => this.tickMetronome(), ms);
  },

  tickMetronome() {
    const beatsPerBar = this.data.beatsPerBar;
    const beat = this._beatIndex || 0;
    playClick(this.ensureClickPlayers(), beat === 0);
    this.setData({ currentBeat: beat });
    this._beatIndex = (beat + 1) % beatsPerBar;
  },

  startMetronome() {
    this.ensureClickPlayers();
    this._beatIndex = 0;
    this.setData({ metroRunning: true, currentBeat: 0 });
    this.rebuildBeatDots(this.data.beatsPerBar, 0);
    this.tickMetronome();
    this.restartMetronomeTimer();
  },

  stopMetronome() {
    if (this._metroTimer) {
      clearInterval(this._metroTimer);
      this._metroTimer = null;
    }
    this._beatIndex = 0;
    if (this.data.metroRunning || this.data.currentBeat !== 0) {
      this.setData({ metroRunning: false, currentBeat: 0 });
    }
  },

  onToggleMetronome() {
    if (this.data.metroRunning) {
      this.stopMetronome();
    } else {
      this.startMetronome();
    }
  },

  stopTuner() {
    if (this._recorder) {
      try {
        this._recorder.stop();
      } catch (_) {
        /* ignore */
      }
      this._recorder = null;
    }
    if (this.data.tunerState !== 'idle' || this.data.noteName !== '—') {
      this.setData({
        tunerState: 'idle',
        tunerError: '',
        noteName: '—',
        noteHz: '',
        noteCents: 0,
        needlePercent: 50,
        inTune: false,
        nearestLabel: '',
      });
    }
  },

  onSelectReference(e) {
    const hz = Number(e.currentTarget.dataset.hz);
    this.setData({ referenceHz: this.data.referenceHz === hz ? null : hz });
  },

  async onToggleTuner() {
    if (this.data.tunerState === 'listening') {
      this.stopTuner();
      return;
    }
    if (this.data.recording) {
      wx.showToast({ title: '请先停止打卡录音', icon: 'none' });
      return;
    }
    this.stopCheckInRecording(false);
    this.setData({ tunerError: '', tunerState: 'idle' });
    try {
      await new Promise((resolve, reject) => {
        wx.getSetting({
          success: (res) => {
            if (res.authSetting['scope.record']) {
              resolve();
              return;
            }
            wx.authorize({
              scope: 'scope.record',
              success: resolve,
              fail: reject,
            });
          },
          fail: reject,
        });
      });
    } catch (_) {
      this.setData({
        tunerState: 'error',
        tunerError: '需要麦克风权限才能调音，请在设置中开启',
      });
      wx.showModal({
        title: '需要麦克风权限',
        content: '请在小程序设置中允许使用麦克风',
        confirmText: '去设置',
        success: (r) => {
          if (r.confirm) wx.openSetting({});
        },
      });
      return;
    }

    const recorder = wx.getRecorderManager();
    this._recorder = recorder;
    recorder.onFrameRecorded((res) => {
      if (!res.frameBuffer || this.data.tunerState !== 'listening') return;
      const samples = pcm16ToFloat32(res.frameBuffer);
      if (samples.length < 512) return;
      const frequency = detectPitch(samples, TUNER_SAMPLE_RATE);
      if (frequency <= 0) {
        this.setData({
          noteName: '—',
          noteHz: '',
          noteCents: 0,
          needlePercent: 50,
          inTune: false,
          nearestLabel: '',
        });
        return;
      }
      const note = frequencyToNote(frequency);
      const cents = note.cents;
      const clamped = Math.max(-50, Math.min(50, cents));
      const needlePercent = ((clamped + 50) / 100) * 100;
      const inTune = Math.abs(cents) <= 5;
      const nearest = nearestTuningString(frequency);
      let nearestLabel = '';
      if (nearest) {
        const inst = nearest.string.instrument === 'guitar' ? '吉他' : '贝斯';
        const sign = nearest.diffHz > 0 ? '+' : '';
        nearestLabel = `${inst} ${nearest.string.label}（${sign}${nearest.diffHz.toFixed(1)} Hz）`;
      }
      this.setData({
        noteName: note.name,
        noteHz: `${note.frequency.toFixed(1)} Hz`,
        noteCents: cents,
        needlePercent,
        inTune,
        nearestLabel,
      });
    });
    recorder.onError(() => {
      this.setData({
        tunerState: 'error',
        tunerError: '无法打开麦克风，请检查权限后重试',
      });
      this._recorder = null;
    });
    recorder.onStop(() => {
      /* ended */
    });

    try {
      recorder.start({
        duration: 600000,
        sampleRate: TUNER_SAMPLE_RATE,
        numberOfChannels: 1,
        encodeBitRate: 48000,
        format: 'PCM',
        frameSize: 8,
      });
      this.setData({ tunerState: 'listening' });
    } catch (_) {
      this.setData({
        tunerState: 'error',
        tunerError: '无法启动录音，请换真机或检查权限',
      });
      this._recorder = null;
    }
  },

  async loadPage() {
    this.setData({ loading: true, error: '' });
    try {
      const data = await request({ url: '/bands/me' });
      const bands = (data.bands || []).map((b) => ({
        id: b.id,
        name: b.name,
      }));

      if (bands.length === 0) {
        this.setData({
          bands: [],
          bandNames: [],
          bandId: '',
          empty: true,
          members: [],
          personalStats: null,
          calendarCells: [],
          selectedLogs: [],
        });
        return;
      }

      const storedId = getCurrentBandId();
      let bandIndex = bands.findIndex((b) => b.id === storedId);
      if (bandIndex < 0) {
        bandIndex = 0;
      }
      const bandId = bands[bandIndex].id;
      setCurrentBandId(bandId);

      this.setData({
        bands,
        bandNames: bands.map((b) => b.name),
        bandIndex,
        bandId,
        empty: false,
      });
      await this.loadPracticeData(bandId);
    } catch (err) {
      this.setData({ error: err.message || '加载失败' });
    } finally {
      this.setData({ loading: false });
    }
  },

  async loadPracticeData(bandId) {
    if (!bandId) {
      return;
    }
    const { month, selectedDate } = this.data;
    try {
      const [todayData, statsData, monthData] = await Promise.all([
        request({ url: `/practices/today?bandId=${encodeURIComponent(bandId)}` }),
        request({ url: `/practices/stats?bandId=${encodeURIComponent(bandId)}` }),
        request({
          url: `/practices?bandId=${encodeURIComponent(bandId)}&month=${encodeURIComponent(month)}`,
        }),
      ]);
      const practices = monthData.practices || [];
      const activeDates = new Set(practices.map((p) => toDateKey(p.date)).filter(Boolean));
      const selectedLogs = selectedDate
        ? practices
            .filter((p) => toDateKey(p.date) === selectedDate)
            .map((p, idx) => mapLog(p, idx))
        : [];
      this.setData({
        members: todayData.members || [],
        personalStats: (statsData.stats && statsData.stats.personal) || null,
        calendarCells: buildCalendarCells(month, activeDates, selectedDate),
        monthPractices: practices,
        selectedLogs,
        error: '',
      });
    } catch (err) {
      this.setData({ error: err.message || '加载练习数据失败' });
    }
  },

  onBandChange(e) {
    const bandIndex = Number(e.detail.value);
    const band = this.data.bands[bandIndex];
    if (!band) {
      return;
    }
    setCurrentBandId(band.id);
    this.setData({ bandIndex, bandId: band.id, selectedDate: '', selectedLogs: [] });
    this.loadPracticeData(band.id);
  },

  onPrevMonth() {
    const [y, m] = this.data.month.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    this.setData({ month, selectedDate: '', selectedLogs: [] });
    this.loadPracticeData(this.data.bandId);
  },

  onNextMonth() {
    const [y, m] = this.data.month.split('-').map(Number);
    const d = new Date(y, m, 1);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    this.setData({ month, selectedDate: '', selectedLogs: [] });
    this.loadPracticeData(this.data.bandId);
  },

  onSelectDay(e) {
    const { date } = e.currentTarget.dataset;
    if (!date) return;
    this.stopAudio();
    const selectedDate = this.data.selectedDate === date ? '' : date;
    const practices = this.data.monthPractices || [];
    const selectedLogs = selectedDate
      ? practices
          .filter((p) => toDateKey(p.date) === selectedDate)
          .map((p, idx) => mapLog(p, idx))
      : [];
    const activeDates = new Set(practices.map((p) => toDateKey(p.date)).filter(Boolean));
    this.setData({
      selectedDate,
      selectedLogs,
      calendarCells: buildCalendarCells(this.data.month, activeDates, selectedDate),
    });
  },

  onDurationInput(e) {
    this.setData({ durationMinutes: e.detail.value });
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value });
  },

  onPickAudioFromChat() {
    if (this.data.recording) {
      wx.showToast({ title: '请先停止录音', icon: 'none' });
      return;
    }
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['mp3', 'wav'],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file) return;
        const name = file.name || '';
        if (!isAllowedAudioName(name)) {
          wx.showToast({ title: '仅支持 mp3 / wav', icon: 'none' });
          return;
        }
        if (file.size && file.size > 10 * 1024 * 1024) {
          wx.showToast({ title: '文件不能超过 10MB', icon: 'none' });
          return;
        }
        this.setData({ audioPath: file.path, audioName: name });
      },
      fail: () => {
        wx.showToast({ title: '未选择文件', icon: 'none' });
      },
    });
  },

  stopCheckInRecording(saveResult) {
    if (!this._checkInRecorder) return;
    this._checkInRecorderSave = Boolean(saveResult);
    try {
      this._checkInRecorder.stop();
    } catch (_) {
      this._checkInRecorder = null;
      this.setData({ recording: false });
    }
  },

  async ensureRecordAuth() {
    return new Promise((resolve, reject) => {
      wx.getSetting({
        success: (res) => {
          if (res.authSetting['scope.record']) {
            resolve();
            return;
          }
          wx.authorize({
            scope: 'scope.record',
            success: resolve,
            fail: reject,
          });
        },
        fail: reject,
      });
    });
  },

  async onToggleRecordAudio() {
    if (this.data.recording) {
      this.stopCheckInRecording(true);
      return;
    }

    this.stopTuner();
    this.stopAudio();

    try {
      await this.ensureRecordAuth();
    } catch (_) {
      wx.showModal({
        title: '需要麦克风权限',
        content: '录音上传需要使用麦克风',
        confirmText: '去设置',
        success: (r) => {
          if (r.confirm) wx.openSetting({});
        },
      });
      return;
    }

    const recorder = wx.getRecorderManager();
    this._checkInRecorder = recorder;
    this._checkInRecorderSave = true;

    recorder.onStop((res) => {
      const save = this._checkInRecorderSave;
      this._checkInRecorder = null;
      this.setData({ recording: false });
      if (!save) return;
      const path = res && res.tempFilePath;
      if (!path) {
        wx.showToast({ title: '录音失败', icon: 'none' });
        return;
      }
      const name = `practice-${Date.now()}.mp3`;
      this.setData({ audioPath: path, audioName: name });
      wx.showToast({ title: '录音已添加', icon: 'success' });
    });

    recorder.onError(() => {
      this._checkInRecorder = null;
      this.setData({ recording: false });
      wx.showToast({ title: '录音出错', icon: 'none' });
    });

    try {
      recorder.start({
        duration: 600000,
        sampleRate: 44100,
        numberOfChannels: 1,
        encodeBitRate: 128000,
        format: 'mp3',
      });
      this.setData({ recording: true });
    } catch (_) {
      this._checkInRecorder = null;
      this.setData({ recording: false });
      wx.showToast({ title: '无法开始录音', icon: 'none' });
    }
  },

  onClearAudio() {
    if (this.data.recording) {
      this.stopCheckInRecording(false);
    }
    this.setData({ audioPath: '', audioName: '' });
  },

  onTogglePlay(e) {
    const { url, key } = e.currentTarget.dataset;
    if (!url) return;
    if (this.data.playingKey === key) {
      this.stopAudio();
      return;
    }
    this.stopAudio();
    const audio = wx.createInnerAudioContext();
    this._audio = audio;
    audio.src = url;
    audio.onEnded(() => {
      this.setData({ playingKey: '' });
      this.stopAudio();
    });
    audio.onError(() => {
      wx.showToast({ title: '播放失败', icon: 'none' });
      this.setData({ playingKey: '' });
      this.stopAudio();
    });
    this.setData({ playingKey: key });
    audio.play();
  },

  async onSubmit() {
    const { bandId, durationMinutes, note, submitting, audioPath, audioName } = this.data;
    if (submitting) {
      return;
    }

    const minutes = Number(durationMinutes);
    if (!bandId || !minutes || minutes < 1) {
      wx.showToast({ title: '请填写练习时长', icon: 'none' });
      return;
    }

    this.setData({ submitting: true });
    try {
      if (audioPath) {
        await uploadPractice({
          bandId,
          durationMinutes: minutes,
          note,
          filePath: audioPath,
          fileName: audioName,
        });
      } else {
        const payload = { bandId, durationMinutes: minutes };
        if (note && note.trim()) {
          payload.note = note.trim();
        }
        await request({
          url: '/practices',
          method: 'POST',
          data: payload,
        });
      }
      wx.showToast({ title: '打卡成功', icon: 'success' });
      this.setData({ note: '', audioPath: '', audioName: '' });
      await this.loadPracticeData(bandId);
    } catch (err) {
      wx.showToast({
        title: err.message || '打卡失败',
        icon: 'none',
        duration: 2500,
      });
    } finally {
      this.setData({ submitting: false });
    }
  },

  onGoCreate() {
    wx.navigateTo({ url: '/pages/band-create/index' });
  },

  onGoJoin() {
    wx.navigateTo({ url: '/pages/band-join/index' });
  },
});

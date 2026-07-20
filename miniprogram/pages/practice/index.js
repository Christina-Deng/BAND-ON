const { getToken } = require('../../utils/auth');
const { request } = require('../../utils/request');
const { getCurrentBandId, setCurrentBandId } = require('../../utils/band');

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

Page({
  data: {
    bands: [],
    bandNames: [],
    bandIndex: 0,
    bandId: '',
    durationMinutes: '',
    note: '',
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
  },

  onShow() {
    if (!getToken()) {
      wx.reLaunch({ url: '/pages/login/index' });
      return;
    }
    this.loadPage();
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
            .map((p) => ({
              displayName: (p.user && p.user.displayName) || '成员',
              durationMinutes: p.durationMinutes || 0,
              note: p.note || '',
            }))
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
    const selectedDate = this.data.selectedDate === date ? '' : date;
    const practices = this.data.monthPractices || [];
    const selectedLogs = selectedDate
      ? practices
          .filter((p) => toDateKey(p.date) === selectedDate)
          .map((p) => ({
            displayName: (p.user && p.user.displayName) || '成员',
            durationMinutes: p.durationMinutes || 0,
            note: p.note || '',
          }))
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

  async onSubmit() {
    const { bandId, durationMinutes, note, submitting } = this.data;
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
      const payload = { bandId, durationMinutes: minutes };
      if (note && note.trim()) {
        payload.note = note.trim();
      }
      await request({
        url: '/practices',
        method: 'POST',
        data: payload,
      });
      wx.showToast({ title: '打卡成功', icon: 'success' });
      this.setData({ note: '' });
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

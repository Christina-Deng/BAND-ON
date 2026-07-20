const { request } = require('../../utils/request');
const { getUserId, setUserId } = require('../../utils/auth');
const {
  INSTRUMENTS,
  PLAYING_EXPERIENCE,
  MUSIC_STYLES,
  getSkillQuestions,
} = require('../../utils/music');

function emptySkills(instrument) {
  const n = getSkillQuestions(instrument).length;
  return Array.from({ length: n }, () => false);
}

Page({
  data: {
    bandId: '',
    instruments: INSTRUMENTS,
    instrumentIndex: 0,
    instrument: 'GUITAR',
    experienceOptions: PLAYING_EXPERIENCE,
    playingExperience: '1-3',
    styles: MUSIC_STYLES.map((s) => ({ ...s, checked: false })),
    skillQuestions: [],
    skills: [],
    loading: false,
    saving: false,
    error: '',
    isEdit: false,
  },

  async onLoad(options) {
    const bandId = options.bandId || '';
    if (!bandId) {
      this.setData({ error: '缺少乐队 ID' });
      return;
    }
    this.setData({ bandId });
    await this.bootstrap(bandId);
  },

  async ensureUserId() {
    let userId = getUserId();
    if (userId) return userId;
    const me = await request({ url: '/auth/me' });
    userId = me.user && me.user.id;
    if (userId) setUserId(userId);
    return userId || '';
  },

  async bootstrap(bandId) {
    this.setData({ loading: true, error: '' });
    try {
      const userId = await this.ensureUserId();
      const data = await request({ url: `/bands/${bandId}` });
      const band = data.band;
      const me = (band.members || []).find((m) => m.user && m.user.id === userId);
      const answers = me && me.questionnaireAnswers;
      const instrument = (me && me.instrument) || 'GUITAR';
      const instrumentIndex = Math.max(
        0,
        INSTRUMENTS.findIndex((i) => i.value === instrument),
      );
      const playingExperience =
        (answers && (answers.playingExperience || answers.weeklyPracticeHours)) || '1-3';
      const selectedStyles = (answers && answers.stylePreferences) || [];
      const questions = getSkillQuestions(instrument);
      const savedSkills = (answers && answers.instrumentSkills) || [];
      const skills = questions.map((_, i) => Boolean(savedSkills[i]));

      this.setData({
        instrument,
        instrumentIndex,
        playingExperience,
        styles: MUSIC_STYLES.map((s) => ({
          ...s,
          checked: selectedStyles.indexOf(s.id) >= 0,
        })),
        skillQuestions: questions,
        skills,
        isEdit: Boolean(answers),
      });
    } catch (err) {
      this.setData({ error: err.message || '加载失败' });
    } finally {
      this.setData({ loading: false });
    }
  },

  onInstrumentChange(e) {
    const instrumentIndex = Number(e.detail.value);
    const instrument = INSTRUMENTS[instrumentIndex].value;
    const questions = getSkillQuestions(instrument);
    this.setData({
      instrumentIndex,
      instrument,
      skillQuestions: questions,
      skills: emptySkills(instrument),
    });
  },

  onExperienceChange(e) {
    this.setData({ playingExperience: e.detail.value });
  },

  onToggleStyle(e) {
    const { id } = e.currentTarget.dataset;
    const styles = this.data.styles.map((s) =>
      s.id === id ? { ...s, checked: !s.checked } : s,
    );
    this.setData({ styles });
  },

  onToggleSkill(e) {
    const index = Number(e.currentTarget.dataset.index);
    const skills = this.data.skills.slice();
    skills[index] = !skills[index];
    this.setData({ skills });
  },

  async onSubmit() {
    const {
      bandId,
      instrument,
      playingExperience,
      styles,
      skills,
      saving,
    } = this.data;
    if (saving) return;

    this.setData({ saving: true, error: '' });
    try {
      const questionnaireAnswers = {
        playingExperience,
        stylePreferences: styles.filter((s) => s.checked).map((s) => s.id),
        instrumentSkills: skills,
      };
      const data = await request({
        url: `/bands/${bandId}/members/me`,
        method: 'PUT',
        data: { instrument, questionnaireAnswers },
      });
      const level = data.member && data.member.skillLevel;
      wx.showToast({
        title: level ? `已保存，等级 ${level}` : '已保存',
        icon: 'success',
      });
      setTimeout(() => {
        wx.navigateBack({ delta: 1 });
      }, 500);
    } catch (err) {
      this.setData({ error: err.message || '保存失败' });
    } finally {
      this.setData({ saving: false });
    }
  },
});

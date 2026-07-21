const POST_TYPES = [
  { value: 'ANNOUNCEMENT', label: '演出通告' },
  { value: 'RECRUITMENT', label: '乐队征集' },
  { value: 'GIG_REQUEST', label: '演出需求' },
];

const FILTERS = [{ value: '', label: '全部' }].concat(POST_TYPES);

function getTypeLabel(type) {
  const found = POST_TYPES.find((t) => t.value === type);
  return found ? found.label : type || '';
}

function formatEventAt(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 16);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day} ${hh}:${mm}`;
}

function mapPostSummary(p) {
  return {
    id: p.id,
    type: p.type,
    typeLabel: getTypeLabel(p.type),
    title: p.title || '',
    bodyPreview: p.bodyPreview || '',
    eventAtLabel: formatEventAt(p.eventAt),
    location: p.location || '',
    budgetNote: p.budgetNote || '',
    authorName: (p.author && p.author.displayName) || '用户',
    responseCount: p.responseCount || 0,
  };
}

function mapPostDetail(p) {
  return {
    id: p.id,
    type: p.type,
    typeLabel: getTypeLabel(p.type),
    title: p.title || '',
    body: p.body || '',
    eventAtLabel: formatEventAt(p.eventAt),
    location: p.location || '',
    budgetNote: p.budgetNote || '',
    authorName: (p.author && p.author.displayName) || '用户',
    responseCount: p.responseCount || 0,
    createdAtLabel: formatEventAt(p.createdAt),
  };
}

module.exports = {
  POST_TYPES,
  FILTERS,
  getTypeLabel,
  formatEventAt,
  mapPostSummary,
  mapPostDetail,
};

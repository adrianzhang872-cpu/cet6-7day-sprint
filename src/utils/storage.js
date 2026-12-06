const STORAGE_KEY = 'cet6_7day_sprint_v1';

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function sanitizeDrafts(rawDrafts) {
  if (!rawDrafts || typeof rawDrafts !== 'object') return {};
  const clean = {};
  for (const [k, v] of Object.entries(rawDrafts)) {
    if (
      v &&
      typeof v === 'object' &&
      Array.isArray(v.queueIds) &&
      typeof v.index === 'number'
    ) {
      clean[k] = {
        queueIds: v.queueIds,
        index: v.index,
        mode: typeof v.mode === 'string' ? v.mode : 'flashcard',
        stats:
          v.stats && typeof v.stats === 'object'
            ? {
                known: Number(v.stats.known) || 0,
                wrong: Number(v.stats.wrong) || 0,
              }
            : { known: 0, wrong: 0 },
      };
    }
  }
  return clean;
}

const DEFAULT_STATE = {
  masteredIds: [],
  wrongIds: [],
  checkIns: [],
  recentDays: [],
  drafts: {},
  accent: 'US',
  theme: 'dark',
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, drafts: {} };
    const parsed = JSON.parse(raw);
    return {
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
      wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
      recentDays: Array.isArray(parsed.recentDays) ? parsed.recentDays : [],
      drafts: sanitizeDrafts(parsed.drafts),
      accent: parsed.accent === 'UK' ? 'UK' : 'US',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return { ...DEFAULT_STATE, drafts: {} };
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in private browsing
  }
}

export function resetProgressState(currentState) {
  const next = {
    ...DEFAULT_STATE,
    drafts: {},
    accent: currentState.accent,
    theme: currentState.theme,
  };
  saveState(next);
  return next;
}

const STORAGE_KEY = 'cet6_7day_sprint_v1';

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const DEFAULT_STATE = {
  masteredIds: [],
  wrongIds: [],
  checkIns: [],
  recentDays: [],
  accent: 'US',
  theme: 'dark',
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return {
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
      wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
      checkIns: Array.isArray(parsed.checkIns) ? parsed.checkIns : [],
      recentDays: Array.isArray(parsed.recentDays) ? parsed.recentDays : [],
      accent: parsed.accent === 'UK' ? 'UK' : 'US',
      theme: parsed.theme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return { ...DEFAULT_STATE };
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
    accent: currentState.accent,
    theme: currentState.theme,
  };
  saveState(next);
  return next;
}

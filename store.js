// Persistence / data layer. Owns all reads and writes to localStorage,
// spaced-repetition scheduling, activity logging and import/export.
// Nothing in here touches the DOM — app.js is the only consumer.

const Store = (() => {
  const STORAGE_KEY = "recall_state_v2";
  const LEGACY_KEY = "gk_flashcards_progress_v1";
  const INTERVAL_DAYS = [0, 1, 3, 7, 14];
  const MAX_LOG_ENTRIES = 1000;

  function dateKey(ts) {
    const d = new Date(ts);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function freshState() {
    return {
      version: 2,
      cards: {},
      customCards: [],
      starred: {},
      streak: { count: 0, lastActiveDate: null },
      log: [], // { ts, type: 'review'|'quiz', outcome?, score?, total? }
      settings: { theme: "dark", dailyGoal: 15 },
    };
  }

  function migrateLegacy() {
    let legacy;
    try {
      legacy = JSON.parse(localStorage.getItem(LEGACY_KEY));
    } catch {
      legacy = null;
    }
    const state = freshState();
    if (legacy && legacy.cards) {
      Object.entries(legacy.cards).forEach(([id, c]) => {
        state.cards[id] = { box: c.box || 0, dueDate: c.dueDate || Date.now() };
      });
      state.streak.count = legacy.streak || 0;
      state.streak.lastActiveDate = legacy.lastActiveDate || null;
    }
    return state;
  }

  function load() {
    let raw;
    try {
      raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    } catch {
      raw = null;
    }
    if (!raw || typeof raw !== "object" || raw.version !== 2) {
      raw = migrateLegacy();
    }
    const base = freshState();
    const merged = {
      ...base,
      ...raw,
      cards: { ...(raw.cards || {}) },
      customCards: Array.isArray(raw.customCards) ? raw.customCards : [],
      starred: { ...(raw.starred || {}) },
      streak: { ...base.streak, ...(raw.streak || {}) },
      log: Array.isArray(raw.log) ? raw.log : [],
      settings: { ...base.settings, ...(raw.settings || {}) },
    };
    return merged;
  }

  let state = load();

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function allCards() {
    return [...DECK, ...state.customCards];
  }

  function ensureCardEntry(id) {
    if (!state.cards[id]) {
      state.cards[id] = { box: 0, dueDate: Date.now() };
    }
    return state.cards[id];
  }

  function dueCards() {
    const now = Date.now();
    return allCards().filter(c => ensureCardEntry(c.id).dueDate <= now);
  }

  function masteredCount() {
    return allCards().filter(c => ensureCardEntry(c.id).box >= 4).length;
  }

  function bumpStreak() {
    const today = dateKey(Date.now());
    const last = state.streak.lastActiveDate;
    if (last === today) return;
    const yesterday = dateKey(Date.now() - 24 * 60 * 60 * 1000);
    state.streak.count = last === yesterday ? state.streak.count + 1 : 1;
    state.streak.lastActiveDate = today;
  }

  function pushLog(entry) {
    state.log.push({ ts: Date.now(), ...entry });
    if (state.log.length > MAX_LOG_ENTRIES) {
      state.log.splice(0, state.log.length - MAX_LOG_ENTRIES);
    }
  }

  function recordReview(cardId, outcome) {
    const entry = ensureCardEntry(cardId);
    if (outcome === "again") entry.box = 0;
    else if (outcome === "good") entry.box = Math.min(entry.box + 1, INTERVAL_DAYS.length - 1);
    else if (outcome === "easy") entry.box = Math.min(entry.box + 2, INTERVAL_DAYS.length - 1);
    entry.dueDate = Date.now() + INTERVAL_DAYS[entry.box] * 24 * 60 * 60 * 1000;
    pushLog({ type: "review", outcome });
    bumpStreak();
    persist();
  }

  function recordQuizResult(score, total) {
    pushLog({ type: "quiz", score, total });
    bumpStreak();
    persist();
  }

  function toggleStar(cardId) {
    state.starred[cardId] = !state.starred[cardId];
    persist();
  }

  function isStarred(cardId) {
    return !!state.starred[cardId];
  }

  function addCustomCard({ category, front, back, explanation }) {
    const id = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    state.customCards.push({ id, category, front, back, explanation: explanation || "", custom: true });
    ensureCardEntry(id);
    persist();
    return id;
  }

  function deleteCustomCard(id) {
    state.customCards = state.customCards.filter(c => c.id !== id);
    delete state.cards[id];
    delete state.starred[id];
    persist();
  }

  function getActivityHeatmap(days = 84) {
    const counts = {};
    state.log.forEach(entry => {
      const key = dateKey(entry.ts);
      counts[key] = (counts[key] || 0) + 1;
    });
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const ts = Date.now() - i * 24 * 60 * 60 * 1000;
      const key = dateKey(ts);
      out.push({ date: key, count: counts[key] || 0 });
    }
    return out;
  }

  function getAccuracyTrend(days = 14) {
    const byDay = {};
    state.log.forEach(entry => {
      if (entry.type !== "review") return;
      const key = dateKey(entry.ts);
      byDay[key] = byDay[key] || { correct: 0, total: 0 };
      byDay[key].total += 1;
      if (entry.outcome !== "again") byDay[key].correct += 1;
    });
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const ts = Date.now() - i * 24 * 60 * 60 * 1000;
      const key = dateKey(ts);
      const d = byDay[key];
      out.push({ date: key, pct: d ? Math.round((d.correct / d.total) * 100) : null, total: d ? d.total : 0 });
    }
    return out;
  }

  function getCategoryBreakdown() {
    const cats = {};
    allCards().forEach(c => {
      cats[c.category] = cats[c.category] || { total: 0, mastered: 0 };
      cats[c.category].total += 1;
      if (ensureCardEntry(c.id).box >= 4) cats[c.category].mastered += 1;
    });
    return Object.entries(cats).map(([category, v]) => ({ category, ...v }));
  }

  function getQuizStats() {
    const quizzes = state.log.filter(e => e.type === "quiz");
    const totalQuestions = quizzes.reduce((s, q) => s + q.total, 0);
    const totalCorrect = quizzes.reduce((s, q) => s + q.score, 0);
    return {
      attempts: quizzes.length,
      avgAccuracy: totalQuestions ? Math.round((totalCorrect / totalQuestions) * 100) : null,
    };
  }

  function exportData() {
    return JSON.stringify(state, null, 2);
  }

  function importData(json) {
    let parsed;
    try {
      parsed = JSON.parse(json);
    } catch {
      return { ok: false, error: "That file isn't valid JSON." };
    }
    if (!parsed || typeof parsed !== "object" || !parsed.cards || typeof parsed.cards !== "object") {
      return { ok: false, error: "That file doesn't look like a Recall backup." };
    }
    const base = freshState();
    state = {
      ...base,
      ...parsed,
      cards: { ...(parsed.cards || {}) },
      customCards: Array.isArray(parsed.customCards) ? parsed.customCards : [],
      starred: { ...(parsed.starred || {}) },
      streak: { ...base.streak, ...(parsed.streak || {}) },
      log: Array.isArray(parsed.log) ? parsed.log : [],
      settings: { ...base.settings, ...(parsed.settings || {}) },
    };
    persist();
    return { ok: true };
  }

  function resetProgress() {
    state = freshState();
    persist();
  }

  function getSettings() {
    return state.settings;
  }

  function setSetting(key, value) {
    state.settings[key] = value;
    persist();
  }

  return {
    allCards,
    ensureCardEntry,
    dueCards,
    masteredCount,
    recordReview,
    recordQuizResult,
    toggleStar,
    isStarred,
    addCustomCard,
    deleteCustomCard,
    getActivityHeatmap,
    getAccuracyTrend,
    getCategoryBreakdown,
    getQuizStats,
    exportData,
    importData,
    resetProgress,
    getSettings,
    setSetting,
    get streak() {
      return state.streak;
    },
  };
})();

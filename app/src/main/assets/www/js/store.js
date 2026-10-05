/* Saved progress: XP, coins, streak, lessons, quests and achievements (kept on the device). */
'use strict';

const Store = (function () {
  const KEY = 'lulearn_v1';

  function today(offset) {
    const d = new Date();
    if (offset) d.setDate(d.getDate() + offset);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function fresh() {
    return {
      onboarded: false, name: '', age: 'teens', lang: 'he', goal: 'speak', dailyGoal: 2,
      xp: 0, coins: 0, streak: 0, bestStreak: 0, lastActive: '',
      lessons: {}, tests: {}, words: {}, favs: {}, mistakes: {},
      stats: { lessonsDone: 0, correct: 0, answered: 0, speaking: 0, perfect: 0, testsPassed: 0, aces: 0, flash: 0, rushBest: 0, dialogs: 0, questsDone: 0 },
      day: null, history: {}, ach: {},
      owned: { none: true, cap: true }, wear: 'cap',
      settings: { sfx: true, rate: 0.95, showTr: true }
    };
  }

  let state = fresh();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) {
      const base = fresh();
      state = Object.assign(base, saved);
      state.stats = Object.assign(base.stats, saved.stats || {});
      state.settings = Object.assign(fresh().settings, saved.settings || {});
    }
  } catch (e) { /* storage unavailable - progress lives for this session only */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  /* ---------- day + streak ---------- */
  function day() {
    const t = today();
    if (!state.day || state.day.date !== t) {
      state.day = { date: t, lessons: 0, xp: 0, correct: 0, speaking: 0, perfect: 0, words: 0, flash: 0, rush: 0, tests: 0, claimed: {}, bonus: false };
      // Streak breaks if the last active day was before yesterday.
      if (state.lastActive && state.lastActive !== t && state.lastActive !== today(-1)) state.streak = 0;
      save();
    }
    return state.day;
  }

  function markActive() {
    const t = today();
    if (state.lastActive === t) return;
    state.streak = state.lastActive === today(-1) ? state.streak + 1 : 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.lastActive = t;
  }

  function add(metric, n) {
    day()[metric] = (day()[metric] || 0) + n;
  }

  function addXp(n) {
    state.xp += n;
    state.coins += n;
    add('xp', n);
    const t = today();
    state.history[t] = (state.history[t] || 0) + n;
  }

  function level() {
    // 1, 2, 3 ... each level needs a bit more XP than the one before.
    let lvl = 1, need = 60, xp = state.xp;
    while (xp >= need) { xp -= need; lvl++; need += 40; }
    return { lvl, into: xp, need };
  }

  /* ---------- course structure ---------- */
  function split(arr, groups) {
    const out = [];
    let i = 0;
    for (let g = 0; g < groups; g++) {
      const size = Math.ceil((arr.length - i) / (groups - g));
      out.push(arr.slice(i, i + size));
      i += size;
    }
    return out;
  }

  /** Lessons of a unit: word lessons, a phrase lesson, then the unit test. */
  function plan(unitId) {
    const u = UNITS[unitId];
    const per = u.abc ? 5 : 6;
    const groups = Math.ceil(u.words.length / per);
    const list = split(u.words, groups).map((ws, i) => ({
      key: unitId + ':' + i, kind: 'words', words: ws, icon: ws[0].emoji,
      title: u.abc ? `Letters ${ws[0].en[0].toUpperCase()}–${ws[ws.length - 1].en[0].toUpperCase()}` : `Words ${i + 1}`,
      sub: ws.map(w => w.en).join(', ')
    }));
    if (u.phrases.length) list.push({ key: unitId + ':p', kind: 'phrases', icon: '💬', title: 'Phrases', sub: u.phrases.slice(0, 2).map(p => p.text).join(' · ') });
    list.push({ key: unitId + ':test', kind: 'test', icon: '🏆', title: 'Unit Test', sub: 'Pass to unlock the next unit' });
    return list;
  }

  function passMark() { return state.age === 'kids' ? 60 : 70; }

  function unitPassed(unitId) { return (state.tests[unitId] || 0) >= passMark(); }

  function unitUnlocked(track, idx) {
    if (idx === 0) return true;
    return unitPassed(TRACKS[track][idx - 1]);
  }

  function lessonDone(key) { return !!state.lessons[key]; }

  function lessonUnlocked(track, unitIdx, lessonIdx) {
    if (!unitUnlocked(track, unitIdx)) return false;
    if (lessonIdx === 0) return true;
    const p = plan(TRACKS[track][unitIdx]);
    return lessonDone(p[lessonIdx - 1].key);
  }

  function unitProgress(unitId) {
    const p = plan(unitId);
    let done = 0;
    p.forEach(l => { if (l.kind === 'test' ? unitPassed(unitId) : lessonDone(l.key)) done++; });
    return { done, total: p.length };
  }

  /** Next lesson to play in a track: {unitIdx, lessonIdx, lesson} or null when everything is done. */
  function next(track) {
    const units = TRACKS[track];
    for (let ui = 0; ui < units.length; ui++) {
      if (!unitUnlocked(track, ui)) break;
      const p = plan(units[ui]);
      for (let li = 0; li < p.length; li++) {
        const l = p[li];
        const done = l.kind === 'test' ? unitPassed(units[ui]) : lessonDone(l.key);
        if (!done) return { unitIdx: ui, lessonIdx: li, lesson: l, unitId: units[ui] };
      }
    }
    return null;
  }

  /* ---------- results ---------- */
  function finish(result) {
    // result: {kind:'lesson'|'test'|'quiz'|'rush'|'review', key, unitId, correct, total, mistakes, words:[en], score}
    day();
    markActive();
    const accuracy = result.total ? Math.round(100 * result.correct / result.total) : 100;
    let xp = 0;
    const out = { accuracy, newWords: 0, passed: false, first: false };

    if (result.kind === 'lesson') {
      const perfect = result.mistakes === 0;
      xp = 10 + (perfect ? 5 : 0) + Math.round(accuracy / 20);
      const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
      out.first = !state.lessons[result.key];
      state.lessons[result.key] = Math.max(state.lessons[result.key] || 0, stars);
      out.stars = stars;
      state.stats.lessonsDone++;
      add('lessons', 1);
      if (perfect) { state.stats.perfect++; add('perfect', 1); }
      (result.words || []).forEach(en => {
        if (!state.words[en]) { state.words[en] = 1; out.newWords++; }
      });
      add('words', out.newWords);
    } else if (result.kind === 'test') {
      const prev = state.tests[result.unitId] || 0;
      state.tests[result.unitId] = Math.max(prev, accuracy);
      out.passed = accuracy >= passMark();
      if (out.passed && prev < passMark()) state.stats.testsPassed++;
      if (accuracy === 100) state.stats.aces++;
      out.stars = accuracy >= 95 ? 3 : accuracy >= 85 ? 2 : out.passed ? 1 : 0;
      xp = out.passed ? 25 + Math.round(accuracy / 10) : 5;
      add('tests', 1);
    } else if (result.kind === 'quiz' || result.kind === 'review') {
      xp = 8 + Math.round(accuracy / 10);
      if (result.kind === 'quiz') add('tests', 1);
      out.stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
    } else if (result.kind === 'dialog') {
      xp = 15;
      state.stats.dialogs++;
    } else if (result.kind === 'flash') {
      xp = 5;
    } else if (result.kind === 'rush') {
      xp = Math.min(40, result.score);
      out.best = result.score > state.stats.rushBest;
      state.stats.rushBest = Math.max(state.stats.rushBest, result.score);
      add('rush', 1);
    }
    out.xp = xp;
    addXp(xp);
    save();
    return out;
  }

  function answered(ok, word) {
    day();
    state.stats.answered++;
    if (ok) { state.stats.correct++; add('correct', 1); }
    if (word) {
      if (!ok) state.mistakes[word] = (state.mistakes[word] || 0) + 1;
      else if (state.mistakes[word]) { state.mistakes[word]--; if (state.mistakes[word] <= 0) delete state.mistakes[word]; }
    }
    save();
  }

  function spoke() { day(); state.stats.speaking++; add('speaking', 1); save(); }
  function flashed() { day(); state.stats.flash++; add('flash', 1); save(); }

  /* ---------- daily quests ---------- */
  function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

  function quests() {
    const d = day();
    const pool = QUEST_POOL.slice();
    const picks = [];
    let h = hash(d.date + state.age);
    while (picks.length < 3) {
      const i = h % pool.length;
      picks.push(pool.splice(i, 1)[0]);
      h = hash(String(h));
    }
    return picks.map(q => ({ ...q, value: Math.min(q.target, d[q.metric] || 0), done: (d[q.metric] || 0) >= q.target, claimed: !!d.claimed[q.id] }));
  }

  function claim(id) {
    const q = quests().find(x => x.id === id);
    if (!q || !q.done || q.claimed) return 0;
    day().claimed[id] = true;
    state.coins += q.reward;
    state.stats.questsDone++;
    save();
    return q.reward;
  }

  function claimBonus() {
    const d = day();
    if (d.bonus || !quests().every(q => q.claimed)) return 0;
    d.bonus = true;
    state.coins += 30;
    save();
    return 30;
  }

  function questsReady() { return quests().filter(q => q.done && !q.claimed).length; }

  /* ---------- achievements ---------- */
  function statValue(stat) {
    if (stat === 'xp') return state.xp;
    if (stat === 'bestStreak') return state.bestStreak;
    if (stat === 'words') return Object.keys(state.words).length;
    if (stat === 'outfits') return Object.keys(state.owned).length - 1;
    return state.stats[stat] || 0;
  }

  /** Returns newly unlocked achievements. */
  function checkAchievements() {
    const got = [];
    ACHIEVEMENTS.forEach(a => {
      if (!state.ach[a.id] && statValue(a.stat) >= a.target) {
        state.ach[a.id] = today();
        got.push(a);
      }
    });
    if (got.length) save();
    return got;
  }

  /* ---------- wardrobe ---------- */
  function buy(id) {
    const item = WARDROBE.find(w => w.id === id);
    if (!item || state.owned[id] || state.coins < item.price) return false;
    state.coins -= item.price;
    state.owned[id] = true;
    state.wear = id;
    save();
    return true;
  }
  function wear(id) { if (state.owned[id]) { state.wear = id; save(); } }

  function reset() {
    const keep = { settings: state.settings };
    state = Object.assign(fresh(), keep);
    save();
    api.state = state;
  }

  const api = {
    state, save, today, day, level, plan, next, unitPassed, unitUnlocked, lessonDone, lessonUnlocked, unitProgress,
    passMark, finish, answered, spoke, flashed, quests, claim, claimBonus, questsReady, statValue, checkAchievements,
    buy, wear, reset, markActive
  };
  return api;
})();

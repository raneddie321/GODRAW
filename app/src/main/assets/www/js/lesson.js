/* Shared helpers + the lesson engine (builds exercises and runs a lesson/test). */
'use strict';

/* ---------- helpers ---------- */
const U = {
  shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  },
  pick(a) { return a[Math.floor(Math.random() * a.length)]; },
  esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); },
  hasLang() { return Store.state.lang !== 'none'; },
  trRaw(item) { const l = Store.state.lang; return (l !== 'none' && item && item.tr && item.tr[l]) || ''; },
  tr(item) { return Store.state.settings.showTr ? U.trRaw(item) : ''; },
  name() { return Store.state.name || 'Friend'; },
  kids() { return Store.state.age === 'kids'; }
};

const Actions = {};

const IC = {
  home: '<path d="M3 11.2 12 3.5l9 7.7V20a1 1 0 0 1-1 1h-5.2v-6H9.2v6H4a1 1 0 0 1-1-1z"/>',
  learn: '<path d="M3 5.5C3 4.7 3.7 4 4.5 4H10a3 3 0 0 1 3 3v13.5c0-1-.9-1.8-2-1.8H4.5c-.8 0-1.5-.7-1.5-1.5zM21 5.5c0-.8-.7-1.5-1.5-1.5H15a2 2 0 0 0-2 2"/><path d="M13 7a3 3 0 0 1 3-3h3.5c.8 0 1.5.7 1.5 1.5v11.7c0 .8-.7 1.5-1.5 1.5H15c-1.1 0-2 .8-2 1.8z"/>',
  practice: '<path d="M12 21s-7.4-4.6-9.6-9.2A5.4 5.4 0 0 1 12 6.1a5.4 5.4 0 0 1 9.6 5.7C19.4 16.4 12 21 12 21z"/>',
  quests: '<path d="M5 22V3.5h12.5l-2 4.2 2 4.3H7V22z"/>',
  profile: '<circle cx="12" cy="7.8" r="4.3"/><path d="M3.5 21c.3-4.6 4-7.6 8.5-7.6s8.2 3 8.5 7.6z"/>',
  speaker: '<path d="M3 9.2h4.2L12.5 5v14l-5.3-4.2H3z"/><path d="M15.5 8.6a4.5 4.5 0 0 1 0 6.8M18.2 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  mic: '<rect x="8.5" y="2" width="7" height="12.5" rx="3.5"/><path d="M5 11a7 7 0 0 0 14 0M12 18.2V22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  back: '<path d="M15 4.5 7.5 12l7.5 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
  play: '<path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.2-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/>',
  gear: '<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.6 5-1.9-.3a7 7 0 0 1-.6 1.5l1.1 1.6-1.9 1.9-1.6-1.1a7 7 0 0 1-1.5.6l-.3 1.9h-2.8l-.3-1.9a7 7 0 0 1-1.5-.6l-1.6 1.1-1.9-1.9 1.1-1.6a7 7 0 0 1-.6-1.5l-1.9-.3v-2.8l1.9-.3a7 7 0 0 1 .6-1.5L4.8 7.6l1.9-1.9 1.6 1.1a7 7 0 0 1 1.5-.6l.3-1.9h2.8l.3 1.9a7 7 0 0 1 1.5.6l1.6-1.1 1.9 1.9-1.1 1.6a7 7 0 0 1 .6 1.5l1.9.3z"/>',
  bell: '<path d="M12 22a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2zM19 16.5l-1.5-1.8V10a5.5 5.5 0 0 0-4.2-5.3V4a1.3 1.3 0 0 0-2.6 0v.7A5.5 5.5 0 0 0 6.5 10v4.7L5 16.5V18h14z"/>',
  chevron: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  star: '<path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/>',
  edit: '<path d="M4 17.5V20h2.5L17.8 8.7l-2.5-2.5zM19.7 6.8a1 1 0 0 0 0-1.4l-1.1-1.1a1 1 0 0 0-1.4 0l-1 1 2.5 2.5z"/>'
};
function ic(name, cls) { return `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IC[name]}</svg>`; }

/* ---------- small UI layer: toast, bottom sheet, popups ---------- */
const UI = {
  toast(msg) {
    const t = document.getElementById('toast');
    t.innerHTML = msg;
    t.className = 'show';
    clearTimeout(UI._tt);
    UI._tt = setTimeout(() => { t.className = ''; }, 2200);
  },
  sheet(html, cls) {
    UI.closeSheet();
    const wrap = document.createElement('div');
    wrap.id = 'sheet';
    wrap.innerHTML = `<div class="sheet-bg" data-act="sheet-close"></div><div class="sheet ${cls || ''}">${html}</div>`;
    document.body.appendChild(wrap);
    requestAnimationFrame(() => wrap.classList.add('open'));
  },
  sheetOpen() { return !!document.getElementById('sheet'); },
  closeSheet() { const s = document.getElementById('sheet'); if (s) s.remove(); },
  confirm(title, msg, yes, onYes, no) {
    UI._yes = onYes;
    UI.sheet(`<h3 class="sheet-title">${title}</h3><p class="muted center">${msg}</p>
      <button class="btn" data-act="sheet-close">${no || 'Cancel'}</button>
      <button class="btn ghost danger" data-act="confirm-yes">${yes}</button>`);
  },
  queue: [],
  achievements(list) {
    UI.queue = UI.queue.concat(list);
    if (!UI.sheetOpen()) UI.nextAchievement();
  },
  nextAchievement() {
    const a = UI.queue.shift();
    if (!a) return;
    LuSpeech.sfx('win');
    UI.sheet(`<div class="ach-pop"><div class="confetti small">${confetti(18)}</div>
      <div class="hex big" style="--c:${a.color}"><span>${a.icon}</span></div>
      <div class="muted">Achievement unlocked!</div><h3 class="sheet-title">${a.title}</h3><p class="muted">${a.desc}</p>
      <button class="btn" data-act="ach-next">Awesome!</button></div>`);
  }
};
Actions['sheet-close'] = () => UI.closeSheet();
Actions['confirm-yes'] = () => { const f = UI._yes; UI.closeSheet(); if (f) f(); };
Actions['ach-next'] = () => { UI.closeSheet(); UI.nextAchievement(); };
Actions.say = (d) => LuSpeech.speak(d.t);
Actions['say-slow'] = (d) => LuSpeech.speak(d.t, true);

function confetti(n) {
  const colors = ['#FFC53D', '#FF5A36', '#1E7BF2', '#2DBE60', '#EC4899', '#8B5CF6'];
  let s = '';
  for (let i = 0; i < n; i++) {
    s += `<i style="left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${(Math.random() * 0.8).toFixed(2)}s;transform:rotate(${Math.floor(Math.random() * 90)}deg)"></i>`;
  }
  return s;
}

function soundBtns(text, big) {
  return `<span class="snd-pair"><button class="sound-btn ${big ? 'big' : ''}" data-act="say" data-t="${U.esc(text)}" aria-label="Listen">${ic('speaker')}</button>` +
    `<button class="sound-btn slow" data-act="say-slow" data-t="${U.esc(text)}" aria-label="Listen slowly">🐢</button></span>`;
}

/* ---------- exercise builders ---------- */
const Ex = (function () {
  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

  function distractors(w, n) {
    const unit = UNITS[w.unit];
    const seenEmoji = new Set([w.emoji]);
    const seenEn = new Set([w.en]);
    const out = [];
    const tryAdd = (x) => {
      if (out.length >= n || seenEmoji.has(x.emoji) || seenEn.has(x.en)) return;
      seenEmoji.add(x.emoji); seenEn.add(x.en); out.push(x);
    };
    U.shuffle(unit.words).forEach(tryAdd);
    U.shuffle(ALL_WORDS.filter(x => x.pos === w.pos)).forEach(tryAdd);
    U.shuffle(ALL_WORDS).forEach(tryAdd);
    return out;
  }

  function otherPhrases(p, n) {
    const pool = UNITS[p.unit].phrases.filter(x => x !== p);
    const extra = U.shuffle(Object.values(UNITS).flatMap(u => u.phrases).filter(x => x !== p && x.unit !== p.unit));
    return U.shuffle(pool).concat(extra).slice(0, n);
  }

  function spellable(w) {
    return /^[a-z]+$/.test(w.en) && w.en.length <= (U.kids() ? 5 : 8);
  }

  function tokens(text) {
    return text.split(' ').map(t => t.replace(/[.,!?¿¡"“”]/g, '')).filter(Boolean);
  }

  const make = {
    intro: (w) => ({ type: 'intro', w }),
    introPhrase: (p) => ({ type: 'intro_phrase', p }),
    listen_pick: (w) => ({ type: 'listen_pick', w, options: U.shuffle([w].concat(distractors(w, 3))) }),
    pick_word: (w) => ({ type: 'pick_word', w, options: U.shuffle([w].concat(distractors(w, U.kids() ? 2 : 3))) }),
    listen_text: (w) => ({ type: 'listen_text', w, options: U.shuffle([w].concat(distractors(w, 3))) }),
    meaning: (w) => ({ type: 'meaning', w, options: U.shuffle([w].concat(distractors(w, 3))) }),
    true_false: (w) => {
      const truth = Math.random() < 0.5;
      return { type: 'true_false', w, shown: truth ? w : distractors(w, 1)[0], answer: truth ? 0 : 1 };
    },
    letter_first: (w) => {
      const L = w.en[0].toUpperCase();
      const others = U.shuffle(ALPHA.replace(L, '').split('')).slice(0, 3);
      return { type: 'letter_first', w, letters: U.shuffle([L].concat(others)), L };
    },
    speak_word: (w) => ({ type: 'speak', text: w.en, emoji: w.emoji, item: w, key: w.en }),
    spell: (w) => {
      const letters = w.en.split('');
      const extra = U.kids() ? [] : U.shuffle('aeiorstnlcdm'.split('').filter(c => !letters.includes(c))).slice(0, 2);
      return { type: 'spell', w, tiles: U.shuffle(letters.concat(extra)) };
    },
    type_word: (w) => ({ type: 'type', text: w.en, item: w, key: w.en }),
    match: (ws) => ({ type: 'match', words: ws, right: U.shuffle(ws), useTr: !U.kids() && Store.state.age === 'adults' && U.hasLang() }),
    speak_phrase: (p) => ({ type: 'speak', text: p.text, emoji: p.emoji, item: p, phrase: true }),
    type_phrase: (p) => ({ type: 'type', text: p.text, item: p, phrase: true }),
    arrange: (p) => {
      const toks = tokens(p.text);
      let extra = [];
      if (!U.kids()) {
        const pool = U.shuffle(ALL_WORDS.filter(w => !w.en.includes(' ') && !toks.map(t => t.toLowerCase()).includes(w.en)));
        extra = (p.wrong || []).filter(x => !x.includes(' ')).slice(0, 1).concat(pool.slice(0, 1).map(w => w.en));
      }
      return { type: 'arrange', p, answer: toks, bank: U.shuffle(toks.concat(extra)) };
    },
    fill: (p) => ({ type: 'fill', p, options: U.shuffle([p.blank].concat(p.wrong.slice(0, 3))) }),
    phrase_meaning: (p) => ({ type: 'phrase_meaning', p, options: U.shuffle([p].concat(otherPhrases(p, 3))) }),
    phrase_listen: (p) => ({ type: 'phrase_listen', p, options: U.shuffle([p].concat(otherPhrases(p, 2))) })
  };

  /** One exercise about a word. production=true prefers speaking/spelling/typing. */
  function forWord(w, production, opts) {
    const age = Store.state.age;
    const lang = U.hasLang();
    const unit = UNITS[w.unit];
    let types;
    if (age === 'kids') {
      types = production ? ['speak_word', 'spell', 'listen_pick'] : ['listen_pick', 'pick_word', 'true_false'];
      if (unit.abc && !production) types.push('letter_first', 'letter_first');
    } else if (age === 'teens') {
      types = production ? ['speak_word', 'spell', 'listen_text'] : ['listen_pick', 'pick_word', 'true_false'].concat(lang ? ['meaning'] : []);
    } else {
      types = production ? ['speak_word', 'type_word', 'spell'] : ['pick_word', 'listen_text'].concat(lang ? ['meaning', 'meaning'] : ['listen_pick']);
    }
    types = types.filter(t => (t !== 'spell' || spellable(w)) && (t !== 'speak_word' || !(opts && opts.noSpeak)));
    if (!types.length) types = ['pick_word'];
    return make[U.pick(types)](w);
  }

  /** One exercise about a phrase; i rotates the type so lessons stay varied. */
  function forPhrase(p, i, opts) {
    const age = Store.state.age;
    const lang = U.hasLang();
    const n = tokens(p.text).length;
    let types;
    if (age === 'kids') {
      types = ['phrase_listen', 'speak_phrase'];
      if (n <= 5) types.push('arrange');
      if (p.blank) types.push('fill');
    } else {
      types = ['arrange', 'speak_phrase', lang ? 'phrase_meaning' : 'phrase_listen'];
      if (p.blank) types.splice(1, 0, 'fill');
      if (age === 'adults' && n <= 6) types.push('type_phrase');
    }
    if (opts && opts.noSpeak) types = types.filter(t => t !== 'speak_phrase');
    return make[types[i % types.length]](p);
  }

  function wordLesson(lesson) {
    const W = lesson.words;
    const seq = [];
    W.forEach((w, i) => {
      seq.push(make.intro(w));
      if (i > 0) seq.push(forWord(W[i - 1], false));
    });
    seq.push(forWord(W[W.length - 1], false));
    if (W.length >= 3) seq.push(make.match(U.shuffle(W).slice(0, U.kids() ? 4 : 5)));
    U.shuffle(W).slice(0, U.kids() ? 2 : 3).forEach(w => seq.push(forWord(w, true)));
    return seq;
  }

  function phraseLesson(unit) {
    const P = U.shuffle(unit.phrases).slice(0, U.kids() ? 4 : 6);
    const seq = [];
    const off = Math.floor(Math.random() * 3);
    P.forEach((p, i) => { seq.push(make.introPhrase(p)); seq.push(forPhrase(p, i + off)); });
    U.shuffle(P).slice(0, U.kids() ? 2 : 3).forEach((p, i) => seq.push(forPhrase(p, i + off + 1)));
    return seq;
  }

  function mixed(words, phrases, n) {
    const noSpeak = { noSpeak: !LuSpeech.canListen() };
    const np = Math.min(phrases.length, Math.round(n * 0.4));
    const nw = n - np;
    const seq = [];
    U.shuffle(words).slice(0, nw).forEach((w, i) => seq.push(forWord(w, i % 3 === 2, noSpeak)));
    U.shuffle(phrases).slice(0, np).forEach((p, i) => seq.push(forPhrase(p, i, noSpeak)));
    return U.shuffle(seq);
  }

  function test(unit) { return mixed(unit.words, unit.phrases, U.kids() ? 8 : 10); }

  function quiz(track) {
    const units = TRACKS[track].filter((id, i) => i === 0 || Store.unitUnlocked(track, i));
    const words = units.flatMap(id => UNITS[id].words);
    const phrases = units.flatMap(id => UNITS[id].phrases);
    return mixed(words, phrases, 10);
  }

  function review() {
    const keys = Object.keys(Store.state.mistakes).sort((a, b) => Store.state.mistakes[b] - Store.state.mistakes[a]);
    let words = keys.map(k => WORD_BY_EN[k]).filter(Boolean).slice(0, 8);
    if (words.length < 4) {
      const learned = U.shuffle(Object.keys(Store.state.words).map(k => WORD_BY_EN[k]).filter(Boolean));
      words = words.concat(learned.filter(w => !words.includes(w)).slice(0, 4 - words.length));
    }
    const seq = [];
    words.forEach((w, i) => seq.push(forWord(w, i % 2 === 1)));
    return seq;
  }

  return { make, forWord, forPhrase, wordLesson, phraseLesson, test, quiz, review, distractors };
})();

/* ---------- lesson runner ---------- */
const Lesson = {
  s: null,
  ui: {},

  /** cfg: {kind:'lesson'|'test'|'quiz'|'review', key, unitId, title, items, words} */
  start(cfg) {
    if (!cfg.items || !cfg.items.length) { UI.toast('Nothing to practice yet — finish a lesson first!'); return; }
    this.s = Object.assign({}, cfg, {
      queue: cfg.items.slice(), idx: 0, completed: 0, total: cfg.items.length,
      questions: cfg.items.filter(e => e.type !== 'intro' && e.type !== 'intro_phrase').length,
      correct: 0, mistakes: 0, started: Date.now()
    });
    this.resetUi();
    App.go('lesson');
  },

  resetUi() { this.ui = { sel: null, built: [], typed: '', matched: {}, selL: null, selR: null, err: 0, tries: 0, resolved: false, flash: null }; },

  get cur() { return this.s.queue[this.s.idx]; },
  get isTest() { return this.s.kind === 'test' || this.s.kind === 'quiz'; },

  render() {
    const s = this.s;
    const pct = Math.round(100 * s.completed / s.total);
    const label = s.kind === 'test' ? '<span class="chip gold">🏆 Unit Test</span>' : s.kind === 'quiz' ? '<span class="chip blue">📝 Quiz</span>' : '';
    document.getElementById('app').innerHTML = `
      <div class="screen lesson">
        <div class="l-top">
          <button class="icon-btn" data-act="lesson-quit" aria-label="Quit">${ic('close')}</button>
          <div class="pbar"><i style="width:${pct}%"></i></div>
          <span class="l-count">${Math.min(s.completed + 1, s.total)}/${s.total}</span>
        </div>
        ${label ? `<div class="l-label">${label}</div>` : ''}
        <div class="l-body" id="lbody"></div>
        <div class="l-foot" id="lfoot"></div>
      </div>`;
    this.paint(true);
  },

  /** Draws the current exercise. first=true on a new exercise (plays its audio). */
  paint(first) {
    const e = this.cur;
    const body = document.getElementById('lbody');
    if (!body) return;
    body.innerHTML = this.view(e);
    document.getElementById('lfoot').innerHTML = this.foot(e);
    if (e.type === 'type') {
      const inp = document.getElementById('typeIn');
      inp.value = this.ui.typed;
      inp.addEventListener('input', () => { this.ui.typed = inp.value; this.updateCheck(); });
      inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && this.ui.typed.trim()) this.check(); });
      if (first) setTimeout(() => inp.focus(), 350);
    }
    if (first) this.autoplay(e);
  },

  autoplay(e) {
    const say = (t) => setTimeout(() => LuSpeech.speak(t), 300);
    switch (e.type) {
      case 'intro': say(UNITS[e.w.unit].abc ? `${e.w.en[0].toUpperCase()} is for ${e.w.en}` : e.w.en); break;
      case 'intro_phrase': say(e.p.text); break;
      case 'listen_pick': case 'listen_text': case 'true_false': case 'meaning': case 'letter_first': say(e.w.en); break;
      case 'spell': say(e.w.en); break;
      case 'speak': case 'type': say(e.text); break;
      case 'arrange': if (!U.trRaw(e.p)) say(e.p.text); break;
      case 'phrase_listen': case 'phrase_meaning': say(e.p.text); break;
      default: break;
    }
  },

  /* ---- views ---- */
  opt(i, inner, extraCls) {
    const ui = this.ui;
    let cls = 'opt ' + (extraCls || '');
    if (ui.sel === i) cls += ' sel';
    if (ui.resolved) {
      if (i === this.answerIndex()) cls += ' right';
      else if (ui.sel === i) cls += ' wrong';
    }
    return `<button class="${cls}" data-act="lesson-opt" data-i="${i}" ${ui.resolved ? 'disabled' : ''}>${inner}</button>`;
  },

  answerIndex() {
    const e = this.cur;
    switch (e.type) {
      case 'listen_pick': case 'pick_word': case 'listen_text': case 'meaning': return e.options.indexOf(e.w);
      case 'true_false': return e.answer;
      case 'letter_first': return e.letters.indexOf(e.L);
      case 'fill': return e.options.indexOf(e.p.blank);
      case 'phrase_meaning': case 'phrase_listen': return e.options.indexOf(e.p);
      default: return -1;
    }
  },

  view(e) {
    const ui = this.ui;
    const key = (i) => `<span class="opt-key">${'abcd'[i]}</span>`;
    switch (e.type) {
      case 'intro': {
        const w = e.w;
        const abc = UNITS[w.unit].abc;
        const tr = U.tr(w);
        const say = abc ? `${w.en[0].toUpperCase()} is for ${w.en}` : w.en;
        return `<h2 class="q-title"><span class="new-tag">NEW</span> ${abc ? 'New letter!' : 'New word!'}</h2>
          <div class="card intro-card pop">
            ${abc ? `<div class="big-letter">${w.en[0].toUpperCase()}<small>${w.en[0]}</small></div>` : ''}
            <div class="big-emoji">${w.emoji}</div>
            <div class="intro-word">${U.esc(w.en)}</div>
            ${tr ? `<div class="tr" dir="auto">${U.esc(tr)}</div>` : ''}
            <div class="row center gap">${soundBtns(say, true)}</div>
          </div>`;
      }
      case 'intro_phrase': {
        const p = e.p;
        const tr = U.tr(p);
        return `<h2 class="q-title"><span class="new-tag">NEW</span> New phrase!</h2>
          <div class="card intro-card pop">
            <div class="big-emoji">${p.emoji}</div>
            <div class="intro-phrase">${U.esc(p.text)}</div>
            ${tr ? `<div class="tr" dir="auto">${U.esc(tr)}</div>` : ''}
            <div class="row center gap">${soundBtns(p.text, true)}</div>
          </div>`;
      }
      case 'listen_pick':
        return `<h2 class="q-title">Tap what you hear</h2>
          <div class="row center gap listen-row">${soundBtns(e.w.en, true)}</div>
          <div class="opts grid2">${e.options.map((o, i) => this.opt(i, `<span class="opt-emoji">${o.emoji}</span>`, 'pic')).join('')}</div>`;
      case 'pick_word':
        return `<h2 class="q-title">What is this?</h2>
          <div class="card emoji-card pop"><div class="big-emoji">${e.w.emoji}</div></div>
          <div class="opts list">${e.options.map((o, i) => this.opt(i, key(i) + U.esc(o.en))).join('')}</div>`;
      case 'listen_text':
        return `<h2 class="q-title">Tap what you hear</h2>
          <div class="row center gap listen-row">${soundBtns(e.w.en, true)}</div>
          <div class="opts list">${e.options.map((o, i) => this.opt(i, key(i) + U.esc(o.en))).join('')}</div>`;
      case 'meaning':
        return `<h2 class="q-title">What does it mean?</h2>
          <div class="card word-card pop"><span class="big-word">${U.esc(e.w.en)}</span>${soundBtns(e.w.en)}</div>
          <div class="opts list">${e.options.map((o, i) => this.opt(i, key(i) + `<span dir="auto">${U.esc(U.trRaw(o))}</span>`)).join('')}</div>`;
      case 'true_false':
        return `<h2 class="q-title">Yes or no?</h2>
          <div class="card tf-card pop"><div class="big-emoji">${e.shown.emoji}</div>
            <div class="tf-word">Is it <b>${U.esc(e.w.en)}</b>?</div>${soundBtns(e.w.en)}</div>
          <div class="opts tf">${this.opt(0, '<span>👍</span> Yes', 'yes')}${this.opt(1, '<span>👎</span> No', 'no')}</div>`;
      case 'letter_first':
        return `<h2 class="q-title">Which letter does it start with?</h2>
          <div class="card emoji-card pop"><div class="big-emoji">${e.w.emoji}</div>${soundBtns(e.w.en)}</div>
          <div class="opts grid2">${e.letters.map((L, i) => this.opt(i, `<span class="opt-letter">${L}${L.toLowerCase()}</span>`, 'pic')).join('')}</div>`;
      case 'speak': {
        const tr = U.tr(e.item);
        const can = LuSpeech.canListen();
        return `<h2 class="q-title"><span class="q-ico">${ic('speaker')}</span> Listen and repeat</h2>
          <div class="card say-card pop">
            ${e.emoji ? `<div class="mid-emoji">${e.emoji}</div>` : ''}
            <div class="say-text">${U.esc(e.text)}</div>
            <div class="row center gap">${soundBtns(e.text)}</div>
          </div>
          <div class="mic-wrap">
            <button class="mic ${ui.listening ? 'on' : ''}" data-act="lesson-mic" ${ui.resolved ? 'disabled' : ''} aria-label="Speak">${ic('mic')}</button>
            <div class="mic-label">${ui.micMsg || (can ? 'Tap to speak' : 'Say it out loud!')}</div>
            ${ui.heard ? `<div class="heard">You said: “${U.esc(ui.heard)}”</div>` : ''}
          </div>
          ${tr ? `<div class="card meaning"><div class="muted small">Meaning</div><div dir="auto">${U.esc(tr)}</div></div>` : ''}`;
      }
      case 'spell': {
        const word = e.w.en;
        const slots = word.split('').map((c, i) => {
          const ti = ui.built[i];
          return ti === undefined ? '<span class="slot"></span>'
            : `<button class="slot filled" data-act="lesson-unspell" data-i="${i}" ${ui.resolved ? 'disabled' : ''}>${e.tiles[ti]}</button>`;
        }).join('');
        return `<h2 class="q-title">Spell the word</h2>
          <div class="card emoji-card pop"><div class="big-emoji">${e.w.emoji}</div>${soundBtns(word)}</div>
          <div class="slots ${ui.resolved ? (ui.ok ? 'ok' : 'bad') : ''}">${slots}</div>
          <div class="tiles">${e.tiles.map((t, i) => `<button class="tile ${ui.built.includes(i) ? 'used' : ''}" data-act="lesson-spell" data-i="${i}" ${ui.resolved ? 'disabled' : ''}>${t}</button>`).join('')}</div>`;
      }
      case 'type':
        return `<h2 class="q-title">Type what you hear</h2>
          <div class="row center gap listen-row">${soundBtns(e.text, true)}</div>
          <input id="typeIn" class="type-in ${ui.resolved ? (ui.ok ? 'ok' : 'bad') : ''}" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Type in English…" ${ui.resolved ? 'disabled' : ''}>
          ${U.tr(e.item) ? `<div class="hint" dir="auto">💡 ${U.esc(U.tr(e.item))}</div>` : ''}`;
      case 'match': {
        const left = e.words.map((w, i) => {
          const m = ui.matched[w.en];
          const cls = m ? 'done' : ui.selL === i ? 'sel' : (ui.flash && ui.flash.l === i ? 'wrong' : '');
          return `<button class="m-item ${cls}" data-act="lesson-match" data-side="l" data-i="${i}" ${m ? 'disabled' : ''}>${U.esc(w.en)}</button>`;
        }).join('');
        const right = e.right.map((w, i) => {
          const m = ui.matched[w.en];
          const cls = m ? 'done' : ui.selR === i ? 'sel' : (ui.flash && ui.flash.r === i ? 'wrong' : '');
          const label = e.useTr ? `<span dir="auto">${U.esc(U.trRaw(w))}</span>` : `<span class="m-emoji">${w.emoji}</span>`;
          return `<button class="m-item ${cls} ${e.useTr ? '' : 'pic'}" data-act="lesson-match" data-side="r" data-i="${i}" ${m ? 'disabled' : ''}>${label}</button>`;
        }).join('');
        return `<h2 class="q-title">Match the pairs</h2><div class="match"><div class="col">${left}</div><div class="col">${right}</div></div>`;
      }
      case 'arrange': {
        const tr = U.trRaw(e.p);
        const line = ui.built.map((ti, pos) => `<button class="tile in" data-act="lesson-unarrange" data-i="${pos}" ${ui.resolved ? 'disabled' : ''}>${U.esc(e.bank[ti])}</button>`).join('');
        return `<h2 class="q-title">Build the sentence</h2>
          <div class="speech-scene">${Mascot.svg({ head: true, pose: 'happy' })}
            <div class="bubble"><span class="b-emoji">${e.p.emoji}</span>${tr ? `<span dir="auto">${U.esc(tr)}</span>` : '<span class="muted">Listen and build it!</span>'}
            ${soundBtns(e.p.text)}</div></div>
          <div class="arr-line ${ui.resolved ? (ui.ok ? 'ok' : 'bad') : ''}">${line || '<span class="muted small">Tap the words below</span>'}</div>
          <div class="tiles">${e.bank.map((t, i) => `<button class="tile ${ui.built.includes(i) ? 'used' : ''}" data-act="lesson-arrange" data-i="${i}" ${ui.resolved ? 'disabled' : ''}>${U.esc(t)}</button>`).join('')}</div>`;
      }
      case 'fill': {
        const p = e.p;
        const chosen = ui.sel !== null ? e.options[ui.sel] : null;
        const tr = U.tr(p);
        return `<h2 class="q-title">Choose the correct answer</h2>
          <div class="speech-scene">${Mascot.svg({ head: true, pose: 'think' })}
            <div class="bubble big">${U.esc(p.before)}<span class="blank ${chosen ? 'filled' : ''}">${chosen ? U.esc(chosen) : '___'}</span>${U.esc(p.after)}</div></div>
          ${tr ? `<div class="hint" dir="auto">💡 ${U.esc(tr)}</div>` : ''}
          <div class="opts list">${e.options.map((o, i) => this.opt(i, key(i) + U.esc(o))).join('')}</div>`;
      }
      case 'phrase_meaning':
        return `<h2 class="q-title">What does it mean?</h2>
          <div class="card word-card pop"><span class="phrase-text">${U.esc(e.p.text)}</span>${soundBtns(e.p.text)}</div>
          <div class="opts list">${e.options.map((o, i) => this.opt(i, key(i) + `<span dir="auto">${U.esc(U.trRaw(o))}</span>`)).join('')}</div>`;
      case 'phrase_listen':
        return `<h2 class="q-title">Tap what you hear</h2>
          <div class="row center gap listen-row">${soundBtns(e.p.text, true)}</div>
          <div class="opts list">${e.options.map((o, i) => this.opt(i, (U.kids() ? `<span class="opt-em">${o.emoji}</span>` : key(i)) + U.esc(o.text))).join('')}</div>`;
      default: return '';
    }
  },

  foot(e) {
    if (e.type === 'intro' || e.type === 'intro_phrase') return `<button class="btn" data-act="lesson-next">Continue</button>`;
    if (this.ui.resolved) return '';
    if (e.type === 'match') return `<div class="muted center small">Tap a word, then its match</div>`;
    if (e.type === 'speak') {
      if (!LuSpeech.canListen()) {
        return `<button class="btn green" data-act="lesson-said">I said it! ${ic('check')}</button>
          <button class="link-btn" data-act="lesson-skip">Skip</button>`;
      }
      return `<button class="link-btn" data-act="lesson-skip">Can't speak now</button>`;
    }
    return `<button class="btn" id="checkBtn" data-act="lesson-check" ${this.canCheck() ? '' : 'disabled'}>Check</button>`;
  },

  canCheck() {
    const e = this.cur, ui = this.ui;
    switch (e.type) {
      case 'spell': return ui.built.length === e.w.en.length;
      case 'arrange': return ui.built.length > 0;
      case 'type': return ui.typed.trim().length > 0;
      default: return ui.sel !== null;
    }
  },

  updateCheck() {
    const b = document.getElementById('checkBtn');
    if (b) b.disabled = !this.canCheck();
  },

  /* ---- interactions ---- */
  choose(i) {
    if (this.ui.resolved) return;
    const e = this.cur;
    this.ui.sel = i;
    LuSpeech.sfx('tap');
    if (e.type === 'pick_word' || e.type === 'listen_text' || e.type === 'fill') {
      const o = e.options[i];
      if (e.type === 'pick_word') LuSpeech.speak(o.en);
    }
    if (U.kids() && e.type !== 'fill') { this.check(); return; }
    this.paint(false);
  },

  check() {
    const e = this.cur, ui = this.ui;
    if (ui.resolved) return;
    let ok = false;
    let note = '';
    switch (e.type) {
      case 'spell': ok = ui.built.map(i => e.tiles[i]).join('') === e.w.en; break;
      case 'arrange': ok = LuSpeech.normalize(ui.built.map(i => e.bank[i]).join(' ')) === LuSpeech.normalize(e.answer.join(' ')); break;
      case 'type': {
        const a = LuSpeech.normalize(ui.typed), b = LuSpeech.normalize(e.text);
        ok = a === b;
        if (!ok && b.length > 4 && LuSpeech.similarity(a, b) >= 0.88) { ok = true; note = `Almost perfect! It's spelled “${e.text}”.`; }
        break;
      }
      default: ok = ui.sel === this.answerIndex();
    }
    this.resolve(ok, note);
  },

  /** Word key used for "review mistakes". */
  wordKey(e) {
    if (e.w) return e.w.en;
    if (e.key) return e.key;
    return null;
  },

  resolve(ok, note, opts) {
    const e = this.cur, ui = this.ui, s = this.s;
    ui.resolved = true;
    ui.ok = ok;
    const neutral = opts && opts.neutral;
    if (!neutral) Store.answered(ok, this.wordKey(e));
    if (ok) {
      s.correct++;
      s.completed++;
      LuSpeech.sfx('good');
    } else {
      s.mistakes++;
      LuSpeech.sfx('bad');
      if (this.isTest) s.completed++;
      else {
        // Try it again at the end of the lesson (fresh copy of the same exercise).
        const again = Object.assign({}, e, { retry: true });
        if (again.options) again.options = U.shuffle(again.options);
        if (again.tiles) again.tiles = U.shuffle(again.tiles);
        if (again.bank) again.bank = U.shuffle(again.bank);
        s.queue.push(again);
        s.total++;
      }
    }
    if (e.retry && ok) s.correct--; // retries don't count toward accuracy
    this.paint(false);
    this.feedback(ok, note);
    const pct = Math.round(100 * s.completed / s.total);
    const bar = document.querySelector('.l-top .pbar i');
    if (bar) bar.style.width = pct + '%';
  },

  answerText(e) {
    switch (e.type) {
      case 'listen_pick': case 'pick_word': case 'listen_text': return `${e.w.emoji} ${e.w.en}`;
      case 'meaning': return `${e.w.en} = <span dir="auto">${U.esc(U.trRaw(e.w))}</span>`;
      case 'true_false': return e.answer === 0 ? `Yes! ${e.w.emoji} is “${e.w.en}”` : `No — ${e.shown.emoji} is “${e.shown.en}”`;
      case 'letter_first': return `${e.L} — ${e.w.emoji} ${e.w.en}`;
      case 'spell': return e.w.en;
      case 'speak': case 'type': return U.esc(e.text);
      case 'arrange': case 'fill': case 'phrase_listen': return U.esc(e.p.text);
      case 'phrase_meaning': return `<span dir="auto">${U.esc(U.trRaw(e.p))}</span>`;
      default: return '';
    }
  },

  feedback(ok, note) {
    const e = this.cur;
    const kidsPraise = ['Amazing! 🌟', 'Great job! 🎉', 'Super star! ⭐', 'You did it! 🥳', 'Wow! 🚀'];
    const praise = ['Amazing!', 'Great job!', 'Excellent!', 'You got it!', 'Perfect!', 'Nice work!', 'Awesome!'];
    const sorry = U.kids() ? ['Almost! Try the next one 💪', 'Oops! Good try! 💛'] : ['Not quite!', 'Almost!', 'Oops!'];
    let inner;
    if (ok) {
      inner = `<div class="fb-row">${Mascot.svg({ head: true, pose: 'cheer' })}<div><b>${U.pick(U.kids() ? kidsPraise : praise)}</b>
        ${note ? `<div class="small">${U.esc(note)}</div>` : ''}</div></div>`;
    } else {
      const ans = this.answerText(e);
      const tr = (e.p && U.tr(e.p)) || '';
      inner = `<div class="fb-row">${Mascot.svg({ head: true, pose: 'sad' })}<div><b>${U.pick(sorry)}</b>
        ${ans ? `<div class="small">Correct answer:</div><div class="fb-ans">${ans}</div>` : ''}
        ${tr && e.type !== 'phrase_meaning' ? `<div class="small" dir="auto">${U.esc(tr)}</div>` : ''}</div></div>`;
      const sayText = e.text || (e.p && e.p.text) || (e.w && e.w.en);
      if (sayText && e.type !== 'speak') setTimeout(() => LuSpeech.speak(sayText), 250);
    }
    const fb = document.createElement('div');
    fb.className = 'fb ' + (ok ? 'ok' : 'bad');
    fb.innerHTML = inner + `<button class="btn ${ok ? 'green' : 'red'}" data-act="lesson-next">${ok ? 'Continue' : 'Got it'}</button>`;
    document.querySelector('.lesson').appendChild(fb);
    requestAnimationFrame(() => fb.classList.add('show'));
  },

  next() {
    const s = this.s;
    const e = this.cur;
    if (e && (e.type === 'intro' || e.type === 'intro_phrase')) s.completed++;
    LuSpeech.stop();
    s.idx++;
    this.resetUi();
    if (s.idx >= s.queue.length) { this.finish(); return; }
    this.render();
  },

  /* spelling / arranging / matching / speaking */
  spell(i) { if (this.ui.built.includes(i) || this.ui.resolved) return; LuSpeech.sfx('tap'); this.ui.built.push(i); this.paint(false); if (U.kids() && this.canCheck()) this.check(); },
  unspell(pos) { if (this.ui.resolved) return; this.ui.built.splice(pos, 1); this.paint(false); },
  arrange(i) { if (this.ui.built.includes(i) || this.ui.resolved) return; LuSpeech.sfx('tap'); this.ui.built.push(i); this.paint(false); },
  unarrange(pos) { if (this.ui.resolved) return; this.ui.built.splice(pos, 1); this.paint(false); },

  match(side, i) {
    const e = this.cur, ui = this.ui;
    if (ui.resolved) return;
    if (side === 'l') { ui.selL = i; LuSpeech.speak(e.words[i].en); } else ui.selR = i;
    if (ui.selL !== null && ui.selR !== null) {
      const l = e.words[ui.selL], r = e.right[ui.selR];
      if (l === r) {
        ui.matched[l.en] = true;
        LuSpeech.sfx('tap');
        ui.selL = ui.selR = null;
        if (Object.keys(ui.matched).length === e.words.length) { this.resolve(ui.err <= 1); return; }
      } else {
        ui.err++;
        LuSpeech.sfx('bad');
        ui.flash = { l: ui.selL, r: ui.selR };
        ui.selL = ui.selR = null;
        setTimeout(() => { ui.flash = null; if (this.cur === e && !ui.resolved) this.paint(false); }, 450);
      }
    }
    this.paint(false);
  },

  mic() {
    const e = this.cur, ui = this.ui;
    if (ui.resolved || ui.listening) return;
    ui.listening = true;
    ui.micMsg = 'Listening…';
    this.paint(false);
    LuSpeech.listen((res, err) => {
      if (this.cur !== e || ui.resolved) return;
      ui.listening = false;
      if (!res) {
        if (err === 'unavailable') { ui.micMsg = 'Speech recognition is not available. Say it out loud!'; this.paint(false); document.getElementById('lfoot').innerHTML = `<button class="btn green" data-act="lesson-said">I said it! ${ic('check')}</button>`; return; }
        ui.micMsg = err === 'cancelled' ? 'Tap to speak' : "I didn't hear you. Tap and try again!";
        this.paint(false);
        return;
      }
      ui.tries++;
      const score = LuSpeech.bestScore(res, e.text);
      ui.heard = res[0];
      const need = U.kids() ? 0.5 : e.phrase ? 0.62 : 0.6;
      if (score >= need) {
        Store.spoke();
        this.resolve(true, score > 0.92 ? 'Your pronunciation is great!' : '');
      } else if (ui.tries >= 3) {
        Store.spoke();
        this.resolve(false);
      } else {
        ui.micMsg = 'Almost! Listen again and try once more 🎯';
        this.paint(false);
      }
    }, e.text);
  },

  said() { Store.spoke(); this.resolve(true); },
  skip() { this.resolve(true, 'Skipped — we will practice speaking later.', { neutral: true }); },

  askQuit() {
    UI.confirm('Quit this lesson?', 'Your progress in this lesson will be lost.', 'Quit', () => { LuSpeech.stop(); App.back(true); }, 'Keep learning');
  },

  finish() {
    const s = this.s;
    const res = Store.finish({ kind: s.kind, key: s.key, unitId: s.unitId, correct: s.correct, total: s.questions, mistakes: s.mistakes, words: s.words });
    const achs = Store.checkAchievements();
    App.replace('result', { kind: s.kind, unitId: s.unitId, key: s.key, res, achs, secs: Math.round((Date.now() - s.started) / 1000) });
  }
};

Actions['lesson-opt'] = (d) => Lesson.choose(+d.i);
Actions['lesson-check'] = () => Lesson.check();
Actions['lesson-next'] = () => Lesson.next();
Actions['lesson-quit'] = () => Lesson.askQuit();
Actions['lesson-spell'] = (d) => Lesson.spell(+d.i);
Actions['lesson-unspell'] = (d) => Lesson.unspell(+d.i);
Actions['lesson-arrange'] = (d) => Lesson.arrange(+d.i);
Actions['lesson-unarrange'] = (d) => Lesson.unarrange(+d.i);
Actions['lesson-match'] = (d) => Lesson.match(d.side, +d.i);
Actions['lesson-mic'] = () => Lesson.mic();
Actions['lesson-said'] = () => Lesson.said();
Actions['lesson-skip'] = () => Lesson.skip();

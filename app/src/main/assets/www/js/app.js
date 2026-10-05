/* Screens + navigation. */
'use strict';

const Screens = {};

const App = {
  stack: [],

  init() {
    Store.day();
    this.stack = [{ name: Store.state.onboarded ? 'home' : 'welcome', params: {} }];
    document.addEventListener('click', (ev) => {
      const el = ev.target.closest('[data-act]');
      if (!el || el.disabled) return;
      const fn = Actions[el.dataset.act];
      if (fn) { ev.preventDefault(); fn(el.dataset, el, ev); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) LuSpeech.stop(); });
    this.render();
  },

  cur() { return this.stack[this.stack.length - 1]; },
  go(name, params) { LuSpeech.stop(); this.stack.push({ name, params: params || {} }); this.render(); },
  replace(name, params) { this.stack[this.stack.length - 1] = { name, params: params || {} }; this.render(); },
  tab(name, params) { LuSpeech.stop(); this.stack.forEach(c => this.leave(c.name)); this.stack = [{ name, params: params || {} }]; this.render(); },
  leave(name) { if (Screens[name + 'Leave']) Screens[name + 'Leave'](); },

  /** Android back button / back arrows. Returns false when the app should close. */
  back(force) {
    if (UI.sheetOpen()) { UI.closeSheet(); return true; }
    const c = this.cur();
    if (c.name === 'lesson' && !force) { Lesson.askQuit(); return true; }
    LuSpeech.stop();
    this.leave(c.name);
    if (this.stack.length > 1) { this.stack.pop(); this.render(); return true; }
    if (c.name === 'onboard') { this.stack = [{ name: 'welcome', params: {} }]; this.render(); return true; }
    if (c.name !== 'home' && c.name !== 'welcome') { this.tab('home'); return true; }
    return false;
  },

  render() {
    const c = this.cur();
    const app = document.getElementById('app');
    document.body.className = 'age-' + Store.state.age;
    UI.closeSheet();
    if (c.name === 'lesson') { Lesson.render(); return; }
    app.innerHTML = Screens[c.name](c.params);
    const sc = app.querySelector('.scroll');
    if (sc) sc.scrollTop = 0;
    if (Screens[c.name + 'After']) Screens[c.name + 'After'](c.params);
  },

  refresh() { const sc = document.querySelector('#app .scroll'); const top = sc ? sc.scrollTop : 0; this.render(); const sc2 = document.querySelector('#app .scroll'); if (sc2) sc2.scrollTop = top; }
};
window.LuApp = App;

/* ---------- shared bits ---------- */
function tabbar(active) {
  const tabs = [['home', 'Home'], ['learn', 'Learn'], ['practice', 'Practice'], ['quests', 'Quests'], ['profile', 'Profile']];
  const ready = Store.questsReady();
  return `<nav class="tabbar">${tabs.map(([id, label]) =>
    `<button class="tab ${active === id ? 'on' : ''}" data-act="tab" data-t="${id}">${ic(id)}<span>${label}</span>${id === 'quests' && ready ? `<em class="dot">${ready}</em>` : ''}</button>`).join('')}</nav>`;
}

function header(title, opts) {
  opts = opts || {};
  return `<header class="hdr">
    ${opts.noBack ? '<span class="icon-btn ghost"></span>' : `<button class="icon-btn" data-act="back" aria-label="Back">${ic('back')}</button>`}
    <div class="hdr-title">${title}${opts.sub ? `<small>${opts.sub}</small>` : ''}</div>
    ${opts.right || '<span class="icon-btn ghost"></span>'}
  </header>`;
}

function coinPill() { return `<span class="coin-pill"><span class="coin">●</span>${Store.state.coins}</span>`; }

function unitColor(track, idx) { return UNIT_COLORS[(idx + (track === 'teens' ? 2 : track === 'adults' ? 4 : 0)) % UNIT_COLORS.length]; }

Actions.tab = (d) => App.tab(d.t);
Actions.back = () => App.back();
Actions.go = (d) => App.go(d.t, d.p ? JSON.parse(d.p) : {});

/* ---------- lesson launching ---------- */
function startLesson(track, unitIdx, lessonIdx) {
  const unitId = TRACKS[track][unitIdx];
  const unit = UNITS[unitId];
  const l = Store.plan(unitId)[lessonIdx];
  if (l.kind === 'words') Lesson.start({ kind: 'lesson', key: l.key, unitId, items: Ex.wordLesson(l), words: l.words.map(w => w.en) });
  else if (l.kind === 'phrases') Lesson.start({ kind: 'lesson', key: l.key, unitId, items: Ex.phraseLesson(unit), words: [] });
  else Lesson.start({ kind: 'test', key: l.key, unitId, items: Ex.test(unit) });
}

Actions['start-next'] = () => {
  const n = Store.next(Store.state.age);
  if (!n) { Actions.quiz(); return; }
  startLesson(Store.state.age, n.unitIdx, n.lessonIdx);
};

Actions['lesson-sheet'] = (d) => {
  const track = d.track, ui = +d.u, li = +d.l;
  const unitId = TRACKS[track][ui];
  const l = Store.plan(unitId)[li];
  if (!Store.lessonUnlocked(track, ui, li)) {
    UI.toast(Store.unitUnlocked(track, ui) ? '🔒 Finish the lesson before this one first' : '🔒 Pass the previous unit test to unlock');
    return;
  }
  const done = l.kind === 'test' ? Store.unitPassed(unitId) : Store.lessonDone(l.key);
  const stars = l.kind === 'test' ? (Store.state.tests[unitId] || 0) : (Store.state.lessons[l.key] || 0);
  UI.sheet(`<div class="lesson-sheet">
      <div class="ls-icon" style="background:${unitColor(track, ui)}">${l.icon}</div>
      <div class="muted small">Unit ${ui + 1} · ${U.esc(UNITS[unitId].title)}</div>
      <h3 class="sheet-title">${U.esc(l.title)}</h3>
      <p class="muted">${U.esc(l.sub)}</p>
      ${l.kind === 'test' ? `<p class="small">You need <b>${Store.passMark()}%</b> to pass.${done ? ` Best score: <b>${stars}%</b>` : ''}</p>`
        : done ? `<div class="stars">${starRow(stars)}</div>` : ''}
      <button class="btn" data-act="start-lesson" data-track="${track}" data-u="${ui}" data-l="${li}">${done ? 'Practice again' : l.kind === 'test' ? 'Start test' : 'Start lesson'} ${ic('play')}</button>
    </div>`);
};
Actions['start-lesson'] = (d) => { UI.closeSheet(); startLesson(d.track, +d.u, +d.l); };

Actions.quiz = () => {
  Lesson.start({ kind: 'quiz', key: 'quiz', unitId: null, items: Ex.quiz(Store.state.age) });
};
Actions.review = () => {
  if (!Object.keys(Store.state.mistakes).length && Object.keys(Store.state.words).length < 4) { UI.toast('No mistakes to review yet. Keep learning! 💪'); return; }
  Lesson.start({ kind: 'review', key: 'review', unitId: null, items: Ex.review() });
};

function starRow(n) { return [1, 2, 3].map(i => `<span class="star ${i <= n ? 'on' : ''}">${ic('star')}</span>`).join(''); }

/* ---------- welcome + onboarding ---------- */
function skyline() {
  return `<svg class="skyline" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <g fill="#9CC8FF" opacity=".55">
      <rect x="0" y="120" width="40" height="80"/><rect x="45" y="95" width="30" height="105"/><rect x="80" y="130" width="45" height="70"/>
      <rect x="300" y="110" width="35" height="90"/><rect x="340" y="85" width="25" height="115"/><rect x="368" y="125" width="40" height="75"/>
    </g>
    <g fill="#6FAEFF" opacity=".6">
      <rect x="22" y="60" width="22" height="140"/><path d="M22 60 L33 30 L44 60Z"/><circle cx="33" cy="80" r="7" fill="#EAF4FF"/>
      <rect x="350" y="40" width="26" height="160"/><path d="M350 40 L363 8 L376 40Z"/><circle cx="363" cy="62" r="8" fill="#EAF4FF"/>
      <circle cx="300" cy="95" r="34" fill="none" stroke="#6FAEFF" stroke-width="4"/><path d="M300 61v68M266 95h68M276 71l48 48M324 71l-48 48" stroke="#6FAEFF" stroke-width="2"/>
    </g>
  </svg>`;
}

Screens.welcome = () => `
  <div class="screen welcome">
    <div class="scroll center-col">
      <div class="logo-big">${logo()}</div>
      <div class="tagline">Learn English<br>Step by Step</div>
      <div class="hero-mascot">${skyline()}${Mascot.svg({ pose: 'wave', acc: 'cap' })}</div>
      <button class="btn big" data-act="ob-start">Get Started <span class="arrow">→</span></button>
      <p class="muted center">Improve your English with fun lessons<br>for kids, young learners and adults</p>
    </div>
  </div>`;
Screens.welcomeAfter = () => setTimeout(() => LuSpeech.speak("Hi! I'm Lu. Let's learn English together!"), 400);

function logo() { return `<span class="lg-lu">Lu</span><span class="lg-learn">Learn</span>`; }

Actions['ob-start'] = () => App.go('onboard', { step: 'age' });

const GOALS = {
  kids: [['fun', '🎈', 'Have Fun'], ['school', '🏫', 'Do Well at School'], ['friends', '🧒', 'Talk with Friends'], ['travel', '✈️', 'Travel with Family']],
  other: [['speak', '💬', 'Speak Confidently'], ['travel', '🧳', 'Travel Abroad'], ['study', '🎓', 'Study at School / University'], ['job', '💼', 'Better Job Opportunities']]
};

Screens.onboard = (p) => {
  const st = Store.state;
  const steps = ['age', 'name', 'lang', 'goal', 'daily'];
  const at = steps.indexOf(p.step);
  const dots = `<div class="steps">${steps.map((s, i) => `<i class="${i <= at ? 'on' : ''}"></i>`).join('')}</div>`;
  let body = '';
  if (p.step === 'age') {
    body = `<h1 class="ob-title">Who is learning?</h1><p class="muted center">We'll make LuLearn just right for you</p>
      <div class="age-cards">${Object.entries(AGES).map(([id, a]) => `
        <button class="age-card ${st.age === id ? 'sel' : ''}" data-act="ob-age" data-v="${id}" style="--c:${a.color}">
          <span class="age-ico">${a.icon}</span><span><b>${a.name}</b><small>${a.ages} · ${a.desc}</small></span>${ic('chevron')}</button>`).join('')}</div>`;
  } else if (p.step === 'name') {
    body = `<div class="ob-mascot">${Mascot.svg({ pose: 'happy' })}<div class="bubble">What's your name?</div></div>
      <input id="nameIn" class="type-in" maxlength="20" placeholder="Your name" value="${U.esc(st.name)}" autocomplete="off">
      <button class="btn" data-act="ob-name">Continue</button>`;
  } else if (p.step === 'lang') {
    body = `<h1 class="ob-title">What language do you speak?</h1><p class="muted center">Lu will show translations to help you</p>
      <div class="lang-list">${Object.entries(LANGS).map(([id, l]) => `
        <button class="lang-item ${st.lang === id ? 'sel' : ''}" data-act="ob-lang" data-v="${id}"><span class="flag">${l.flag}</span><span dir="auto"><b>${l.name}</b><small>${l.label}</small></span></button>`).join('')}</div>`;
  } else if (p.step === 'goal') {
    const goals = st.age === 'kids' ? GOALS.kids : GOALS.other;
    body = `<h1 class="ob-title">What's your goal?</h1><p class="muted center">Choose the reason you want to learn English</p>
      <div class="goal-grid">${goals.map(([id, icon, label]) => `
        <button class="goal ${st.goal === id ? 'sel' : ''}" data-act="ob-goal" data-v="${id}"><span class="goal-ico">${icon}</span><b>${label}</b></button>`).join('')}</div>
      <button class="btn" data-act="ob-next" data-v="daily">Continue</button>`;
  } else if (p.step === 'daily') {
    const opts = [[1, '🙂', 'Easy', '1 lesson a day'], [2, '💪', 'Regular', '2 lessons a day'], [3, '🔥', 'Serious', '3 lessons a day'], [5, '🚀', 'Super', '5 lessons a day']];
    body = `<h1 class="ob-title">Pick a daily goal</h1><p class="muted center">Small steps every day make big progress!</p>
      <div class="lang-list">${opts.map(([n, icon, label, sub]) => `
        <button class="lang-item ${st.dailyGoal === n ? 'sel' : ''}" data-act="ob-daily" data-v="${n}"><span class="flag">${icon}</span><span><b>${label}</b><small>${sub}</small></span></button>`).join('')}</div>
      <button class="btn" data-act="ob-done">Start learning!</button>`;
  }
  return `<div class="screen onboard">${header(dots, { right: '<span class="icon-btn ghost"></span>' })}<div class="scroll pad">${body}</div></div>`;
};
Screens.onboardAfter = (p) => {
  if (p.step === 'name') {
    const inp = document.getElementById('nameIn');
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') Actions['ob-name'](); });
    setTimeout(() => LuSpeech.speak("What's your name?"), 300);
  }
};
function obNext(step) { App.go('onboard', { step }); }
Actions['ob-age'] = (d) => {
  const s = Store.state;
  s.age = d.v;
  s.settings.rate = d.v === 'kids' ? 0.8 : 0.95;
  if (d.v === 'kids') s.goal = 'fun'; else if (s.goal === 'fun') s.goal = 'speak';
  Store.save();
  obNext('name');
};
Actions['ob-name'] = () => {
  const v = (document.getElementById('nameIn').value || '').trim().slice(0, 20);
  Store.state.name = v;
  Store.save();
  obNext('lang');
};
Actions['ob-lang'] = (d) => { Store.state.lang = d.v; Store.save(); obNext('goal'); };
Actions['ob-goal'] = (d) => { Store.state.goal = d.v; Store.save(); App.refresh(); };
Actions['ob-next'] = (d) => obNext(d.v);
Actions['ob-daily'] = (d) => { Store.state.dailyGoal = +d.v; Store.save(); App.refresh(); };
Actions['ob-done'] = () => {
  Store.state.onboarded = true;
  Store.save();
  App.tab('home');
  LuSpeech.speak(`Welcome, ${U.name()}! Let's start!`);
};

/* ---------- home ---------- */
Screens.home = () => {
  const st = Store.state;
  const d = Store.day();
  const track = st.age;
  const nx = Store.next(track);
  const goalPct = Math.min(100, Math.round(100 * d.lessons / st.dailyGoal));
  let hero;
  if (nx) {
    const u = UNITS[nx.unitId];
    hero = `<button class="hero-card" data-act="start-next" style="--c:${unitColor(track, nx.unitIdx)}">
      ${skyline()}
      <div class="hero-text"><b>Unit ${nx.unitIdx + 1}</b><span>${U.esc(u.title)}</span><small>${nx.lesson.kind === 'test' ? '🏆 Unit test' : U.esc(nx.lesson.title)}</small></div>
      <div class="hero-mascot-s">${Mascot.svg({ pose: 'cheer' })}</div>
      <span class="play-btn">${ic('play')}</span></button>`;
  } else {
    hero = `<button class="hero-card" data-act="quiz" style="--c:#8B5CF6">${skyline()}
      <div class="hero-text"><b>All units done! 🎉</b><span>Take a Quick Quiz</span><small>Keep your English sharp</small></div>
      <div class="hero-mascot-s">${Mascot.svg({ pose: 'cheer' })}</div><span class="play-btn">${ic('play')}</span></button>`;
  }
  const qs = Store.quests();
  const units = TRACKS[track].map((id, i) => {
    const u = UNITS[id];
    const unlocked = Store.unitUnlocked(track, i);
    const passed = Store.unitPassed(id);
    const pr = Store.unitProgress(id);
    const status = passed ? `<span class="st ok">${ic('check')}</span>` : unlocked ? `<span class="st play">${ic('play')}</span>` : `<span class="st lock">${ic('lock')}</span>`;
    return `<button class="unit-row ${unlocked ? '' : 'locked'}" data-act="open-unit" data-u="${i}">
      <span class="u-ico" style="background:${unitColor(track, i)}">${u.icon}</span>
      <span class="u-txt"><b>Unit ${i + 1}</b><span>${U.esc(u.title)}</span>${unlocked && !passed ? `<i class="mini-bar"><i style="width:${Math.round(100 * pr.done / pr.total)}%"></i></i>` : ''}</span>${status}</button>`;
  }).join('');
  return `<div class="screen home">
    <header class="topbar"><div class="logo">${logo()}</div>${coinPill()}
      <button class="icon-btn bell" data-act="tab" data-t="quests" aria-label="Quests">${ic('bell')}${Store.questsReady() ? '<em class="dot"></em>' : ''}</button></header>
    <div class="scroll pad">
      <div class="hello">Hi, ${U.esc(U.name())}! 👋</div>
      <div class="card progress-card">
        <div class="flame ${st.streak ? '' : 'off'}">🔥</div>
        <div class="pc-mid"><small class="muted">Your Progress</small><b>${st.streak ? `Day ${st.streak} Streak!` : 'Start your streak!'}</b>
          <div class="pbar"><i style="width:${goalPct}%"></i></div></div>
        <div class="pc-right">${Mascot.svg({ head: true, pose: goalPct >= 100 ? 'cheer' : 'happy' })}<small>${Math.min(d.lessons, st.dailyGoal)}/${st.dailyGoal}</small></div>
      </div>
      <h3 class="sec">Continue Learning</h3>
      ${hero}
      <div class="sec-head"><h3>Daily Quests</h3><button class="link" data-act="tab" data-t="quests">See All</button></div>
      <div class="card quest-mini">${qs.map(q => `<div class="qm"><span class="qm-ico">${q.icon}</span><span class="qm-t">${q.title}<i class="mini-bar"><i style="width:${Math.round(100 * q.value / q.target)}%"></i></i></span><span class="qm-v">${q.claimed ? '✅' : `${q.value}/${q.target}`}</span></div>`).join('')}</div>
      <div class="sec-head"><h3>Practice</h3></div>
      <div class="quick-row">
        <button class="quick" data-act="go" data-t="speakList" style="--c:#1E7BF2">🎤<span>Speak</span></button>
        <button class="quick" data-act="go" data-t="vocab" style="--c:#2DBE60">📖<span>Words</span></button>
        <button class="quick" data-act="go" data-t="rush" style="--c:#FF5A36">⏱️<span>Word Rush</span></button>
        <button class="quick" data-act="quiz" style="--c:#8B5CF6">📝<span>Quiz</span></button>
      </div>
      <div class="sec-head"><h3>All Units</h3><button class="link" data-act="tab" data-t="learn">See All</button></div>
      <div class="card unit-list">${units}</div>
      <div class="spacer"></div>
    </div>
    ${tabbar('home')}
  </div>`;
};
Actions['open-unit'] = (d) => App.tab('learn', { track: Store.state.age, focus: +d.u });

/* ---------- learn (path map) ---------- */
Screens.learn = (p) => {
  const track = p.track || Store.state.age;
  const offs = [0, 46, 70, 46, 0, -46, -70, -46];
  const nx = Store.next(track);
  let html = '';
  TRACKS[track].forEach((id, ui) => {
    const u = UNITS[id];
    const unlocked = Store.unitUnlocked(track, ui);
    const pr = Store.unitProgress(id);
    const color = unitColor(track, ui);
    html += `<div class="unit-banner ${unlocked ? '' : 'locked'}" id="unit-${ui}" style="--c:${color}">
      <div><small>UNIT ${ui + 1}</small><b>${U.esc(u.title)}</b><span>${U.esc(u.sub)}</span></div>
      <div class="ub-right"><span class="ub-ico">${unlocked ? u.icon : '🔒'}</span><small>${pr.done}/${pr.total}</small></div></div>
      <div class="path">`;
    Store.plan(id).forEach((l, li) => {
      const open = Store.lessonUnlocked(track, ui, li);
      const done = l.kind === 'test' ? Store.unitPassed(id) : Store.lessonDone(l.key);
      const current = nx && nx.unitIdx === ui && nx.lessonIdx === li;
      const stars = l.kind === 'test' ? (done ? 3 : 0) : (Store.state.lessons[l.key] || 0);
      const cls = done ? 'done' : current ? 'current' : open ? 'open' : 'locked';
      const icon = l.kind === 'test' ? '🏆' : l.kind === 'phrases' ? '💬' : (open || done ? l.icon : '');
      html += `<div class="node-wrap" style="transform:translateX(${offs[li % offs.length]}px)">
        ${current ? '<div class="start-tip">START</div>' : ''}
        <button class="node ${cls} ${l.kind}" style="--c:${color}" data-act="lesson-sheet" data-track="${track}" data-u="${ui}" data-l="${li}" ${current ? 'id="current-node"' : ''}>
          ${icon ? `<span>${icon}</span>` : ic('lock')}</button>
        ${done && l.kind !== 'test' ? `<div class="node-stars">${starRow(stars)}</div>` : `<div class="node-label">${U.esc(l.kind === 'test' ? 'Test' : l.title)}</div>`}
      </div>`;
      if (li === 1) html += `<div class="path-mascot ${ui % 2 ? 'l' : 'r'}">${Mascot.svg({ pose: ui % 2 ? 'wave' : 'happy' })}</div>`;
    });
    html += `</div>`;
  });
  const tabs = Object.entries(AGES).map(([id, a]) => `<button class="seg ${id === track ? 'on' : ''}" data-act="learn-track" data-v="${id}">${a.icon} ${a.name.replace('Little ', '').replace(' Learners', '')}</button>`).join('');
  return `<div class="screen learn">
    <header class="topbar"><div class="hdr-title left">Learn</div>${coinPill()}</header>
    <div class="segs">${tabs}</div>
    <div class="scroll pad map">${html}<div class="spacer"></div></div>
    ${tabbar('learn')}
  </div>`;
};
Screens.learnAfter = (p) => {
  let el = null;
  if (p.focus !== undefined) el = document.getElementById('unit-' + p.focus);
  else el = document.getElementById('current-node');
  if (el) setTimeout(() => el.scrollIntoView({ block: p.focus !== undefined ? 'start' : 'center', behavior: 'auto' }), 30);
};
Actions['learn-track'] = (d) => App.replace('learn', { track: d.v });

/* ---------- result ---------- */
Screens.result = (p) => {
  const r = p.res;
  const failed = p.kind === 'test' && !r.passed;
  const unit = p.unitId ? UNITS[p.unitId] : null;
  let title, sub;
  if (p.kind === 'test') {
    title = failed ? 'Keep Practicing!' : 'Unit Complete!';
    sub = failed ? `You need ${Store.passMark()}% to pass. You can do it! 💪` : `You passed “${unit.title}”! 🎉`;
  } else if (p.kind === 'quiz') { title = 'Quiz Complete!'; sub = 'Great work! 🎉'; }
  else if (p.kind === 'review') { title = 'Review Complete!'; sub = 'Mistakes are how we learn! 🧠'; }
  else { title = 'Lesson Complete!'; sub = U.kids() ? 'You are a super star! 🌟' : 'Great work! 🎉'; }
  const mins = Math.floor(p.secs / 60), secs = p.secs % 60;
  let nextBtn = `<button class="btn big" data-act="result-continue">Continue</button>`;
  if (failed) nextBtn = `<button class="btn big" data-act="result-retry" data-u="${p.unitId}">Try again</button><button class="btn ghost" data-act="result-continue">Back to map</button>`;
  return `<div class="screen result">
    <div class="scroll center-col pad">
      ${failed ? '' : `<div class="confetti">${confetti(40)}</div>`}
      <div class="res-mascot">${Mascot.svg({ pose: failed ? 'sad' : 'cheer' })}</div>
      <h1 class="res-title">${title}</h1>
      <p class="muted center">${sub}</p>
      ${r.stars !== undefined ? `<div class="stars big">${starRow(r.stars)}</div>` : ''}
      <div class="res-stats">
        <div class="rs xp"><small>Total XP</small><b>⚡ ${r.xp}</b></div>
        <div class="rs acc"><small>${p.kind === 'test' ? 'Score' : 'Accuracy'}</small><b>🎯 ${r.accuracy}%</b></div>
        <div class="rs time"><small>Time</small><b>⏱️ ${mins}:${String(secs).padStart(2, '0')}</b></div>
      </div>
      ${r.newWords ? `<div class="chip green">📖 ${r.newWords} new words learned</div>` : ''}
      <div class="points-pill"><span class="coin">●</span> +${r.xp} Points</div>
      ${nextBtn}
    </div></div>`;
};
Screens.resultAfter = (p) => {
  const failed = p.kind === 'test' && !p.res.passed;
  LuSpeech.sfx(failed ? 'bad' : 'win');
  setTimeout(() => LuSpeech.speak(failed ? 'Good try! Practice a little more and try again.' : U.pick(['Great job!', 'Amazing work!', 'You did it!', 'Fantastic!'])), 500);
  if (p.achs && p.achs.length) setTimeout(() => UI.achievements(p.achs), 1200);
};
Actions['result-continue'] = () => {
  const c = App.cur();
  const p = c.params;
  if (p.kind === 'test' || p.kind === 'lesson') {
    const track = Store.state.age;
    const prev = App.stack[App.stack.length - 2];
    if (prev && prev.name === 'learn') { App.back(); return; }
    App.tab('learn', { track });
    return;
  }
  App.back();
};
Actions['result-retry'] = (d) => {
  const unit = UNITS[d.u];
  App.stack.pop();
  Lesson.start({ kind: 'test', key: d.u + ':test', unitId: d.u, items: Ex.test(unit) });
};

/* ---------- practice hub ---------- */
Screens.practice = () => {
  const mistakes = Object.keys(Store.state.mistakes).length;
  const cards = [
    ['vocab', '📖', 'Vocabulary', 'All words with sound', '#2DBE60', 'go'],
    ['flash', '🃏', 'Flashcards', 'Flip and remember', '#F59E0B', 'go'],
    ['speakList', '🎤', 'Speaking', 'Talk with Lu', '#1E7BF2', 'go'],
    ['quiz', '📝', 'Quick Quiz', '10 mixed questions', '#8B5CF6', 'quiz'],
    ['rush', '⏱️', 'Word Rush', '60 second game', '#FF5A36', 'go'],
    ['review', '🔁', 'Review Mistakes', mistakes ? `${mistakes} words to fix` : 'Practice weak words', '#14B8A6', 'review']
  ];
  return `<div class="screen practice">
    <header class="topbar"><div class="hdr-title left">Practice</div>${coinPill()}</header>
    <div class="scroll pad">
      <div class="card banner-card">${Mascot.svg({ head: true, pose: 'wave' })}<div><b>Practice makes perfect!</b><small class="muted">Choose a game or an activity</small></div></div>
      <div class="pr-grid">${cards.map(([t, icon, title, sub, c, act]) => `
        <button class="pr-card" data-act="${act}" data-t="${t}" style="--c:${c}"><span class="pr-ico">${icon}</span><b>${title}</b><small>${sub}</small></button>`).join('')}</div>
      <div class="spacer"></div>
    </div>
    ${tabbar('practice')}
  </div>`;
};

/* ---------- vocabulary ---------- */
const VocabUI = { q: '', f: 'all' };
Screens.vocab = () => {
  const chips = [['all', 'All'], ['n', 'Nouns'], ['v', 'Verbs'], ['adj', 'Adjectives'], ['learned', 'Learned'], ['fav', '⭐ Saved']];
  return `<div class="screen vocab">${header('Vocabulary', { sub: `${ALL_WORDS.length} words` })}
    <div class="pad-x">
      <label class="search">${ic('search')}<input id="vq" type="search" placeholder="Search words…" value="${U.esc(VocabUI.q)}" autocomplete="off"></label>
      <div class="chips">${chips.map(([id, l]) => `<button class="chip-btn ${VocabUI.f === id ? 'on' : ''}" data-act="vocab-f" data-v="${id}">${l}</button>`).join('')}</div>
    </div>
    <div class="scroll pad-x"><div class="card word-list" id="wlist"></div><div class="spacer"></div></div></div>`;
};
function vocabRows() {
  const q = VocabUI.q.trim().toLowerCase();
  const st = Store.state;
  const list = ALL_WORDS.filter(w => {
    if (VocabUI.f === 'fav' && !st.favs[w.en]) return false;
    if (VocabUI.f === 'learned' && !st.words[w.en]) return false;
    if (['n', 'v', 'adj'].includes(VocabUI.f) && w.pos !== VocabUI.f) return false;
    if (!q) return true;
    return w.en.includes(q) || Object.values(w.tr).some(t => t && t.toLowerCase().includes(q));
  });
  if (!list.length) return `<div class="empty">${Mascot.svg({ head: true, pose: 'think' })}<p class="muted">No words found</p></div>`;
  return list.map(w => `<div class="w-row">
      <button class="sound-btn sm" data-act="say" data-t="${U.esc(w.en)}" aria-label="Listen">${ic('speaker')}</button>
      <button class="w-main" data-act="word-info" data-w="${U.esc(w.en)}"><span class="w-em">${w.emoji}</span><b>${U.esc(w.en)}</b>${st.words[w.en] ? '<i class="learned-dot"></i>' : ''}</button>
      <span class="w-tr" dir="auto">${U.esc(U.tr(w))}</span>
      <button class="fav ${st.favs[w.en] ? 'on' : ''}" data-act="fav" data-w="${U.esc(w.en)}" aria-label="Save">${ic('star')}</button></div>`).join('');
}
Screens.vocabAfter = () => {
  document.getElementById('wlist').innerHTML = vocabRows();
  const inp = document.getElementById('vq');
  inp.addEventListener('input', () => { VocabUI.q = inp.value; document.getElementById('wlist').innerHTML = vocabRows(); });
};
Actions['vocab-f'] = (d) => { VocabUI.f = d.v; App.refresh(); };
Actions.fav = (d, el) => {
  const f = Store.state.favs;
  if (f[d.w]) delete f[d.w]; else f[d.w] = 1;
  Store.save();
  el.classList.toggle('on', !!f[d.w]);
  LuSpeech.sfx('tap');
};
Actions['word-info'] = (d) => {
  const w = WORD_BY_EN[d.w];
  if (!w) return;
  LuSpeech.speak(w.en);
  const u = UNITS[w.unit];
  const ex = u.phrases.find(p => new RegExp('\\b' + w.en.replace(/[-]/g, '\\-') + '\\b', 'i').test(p.text));
  const posName = { n: 'noun', v: 'verb', adj: 'adjective', num: 'number', other: 'word' }[w.pos] || 'word';
  UI.sheet(`<div class="word-sheet"><div class="big-emoji">${w.emoji}</div><h3 class="sheet-title">${U.esc(w.en)}</h3>
    <div class="muted small">${posName} · ${U.esc(u.title)}</div>
    ${U.trRaw(w) ? `<div class="tr big" dir="auto">${U.esc(U.trRaw(w))}</div>` : ''}
    <div class="row center gap">${soundBtns(w.en)}</div>
    ${ex ? `<div class="card example"><small class="muted">Example</small><div>${U.esc(ex.text)}</div>${U.trRaw(ex) ? `<div class="small muted" dir="auto">${U.esc(U.trRaw(ex))}</div>` : ''}<button class="sound-btn sm" data-act="say" data-t="${U.esc(ex.text)}">${ic('speaker')}</button></div>` : ''}
  </div>`);
};

/* ---------- flashcards ---------- */
const Flash = { deck: [], i: 0, flipped: false, known: 0 };
function buildDeck() {
  let words = Object.keys(Store.state.words).map(k => WORD_BY_EN[k]).filter(Boolean);
  const favs = Object.keys(Store.state.favs).map(k => WORD_BY_EN[k]).filter(Boolean);
  words = Array.from(new Set(favs.concat(words)));
  if (words.length < 6) words = words.concat(TRACKS[Store.state.age].flatMap(id => UNITS[id].words).filter(w => !words.includes(w)));
  return U.shuffle(words).slice(0, 10);
}
Screens.flash = () => {
  if (!Flash.deck.length) { Flash.deck = buildDeck(); Flash.i = 0; Flash.flipped = false; Flash.known = 0; }
  if (Flash.i >= Flash.deck.length) {
    return `<div class="screen flash">${header('Flashcards')}<div class="scroll center-col pad">
      <div class="confetti">${confetti(24)}</div><div class="res-mascot">${Mascot.svg({ pose: 'cheer' })}</div>
      <h1 class="res-title">Deck complete!</h1><p class="muted">You knew ${Flash.known} of ${Flash.deck.length} words right away.</p>
      <button class="btn big" data-act="flash-new">New deck</button><button class="btn ghost" data-act="back">Done</button></div></div>`;
  }
  const w = Flash.deck[Flash.i];
  const tr = U.trRaw(w);
  return `<div class="screen flash">${header('Flashcards', { sub: `${Flash.i + 1} / ${Flash.deck.length}` })}
    <div class="scroll center-col pad">
      <div class="pbar wide"><i style="width:${Math.round(100 * Flash.i / Flash.deck.length)}%"></i></div>
      <button class="flashcard ${Flash.flipped ? 'flipped' : ''}" data-act="flash-flip">
        <div class="fc-face front"><b>${U.esc(w.en)}</b><small class="muted">Tap to flip</small></div>
        <div class="fc-face back"><span class="big-emoji">${w.emoji}</span><b>${U.esc(w.en)}</b>${tr ? `<span class="tr" dir="auto">${U.esc(tr)}</span>` : ''}</div>
      </button>
      <div class="row center gap">${soundBtns(w.en)}</div>
      ${Flash.flipped ? `<div class="row gap full"><button class="btn red" data-act="flash-ans" data-v="0">🔁 Again</button><button class="btn green" data-act="flash-ans" data-v="1">✓ I know it</button></div>`
        : `<button class="btn" data-act="flash-flip">Show answer</button>`}
    </div></div>`;
};
Screens.flashAfter = () => { const w = Flash.deck[Flash.i]; if (w && !Flash.flipped) setTimeout(() => LuSpeech.speak(w.en), 250); };
Actions['flash-flip'] = () => { Flash.flipped = !Flash.flipped; LuSpeech.sfx('flip'); App.refresh(); };
Actions['flash-ans'] = (d) => {
  const w = Flash.deck[Flash.i];
  if (!w) return;
  Store.flashed();
  if (d.v === '1') { Flash.known++; Store.state.words[w.en] = Store.state.words[w.en] || 1; Store.save(); }
  else Flash.deck.push(w);
  Flash.i++;
  Flash.flipped = false;
  if (Flash.i >= Flash.deck.length) {
    Store.finish({ kind: 'flash', correct: Flash.known, total: Flash.deck.length });
    const achs = Store.checkAchievements();
    if (achs.length) setTimeout(() => UI.achievements(achs), 600);
    LuSpeech.sfx('win');
  }
  App.refresh();
};
Actions['flash-new'] = () => { Flash.deck = []; App.refresh(); };
Screens.flashLeave = () => { Flash.deck = []; };

/* ---------- word rush game ---------- */
const Rush = {
  running: false, score: 0, left: 60, timer: null, cur: null, opts: [], lock: false,
  pool() {
    const ids = TRACKS[Store.state.age].filter((id, i) => i === 0 || Store.unitUnlocked(Store.state.age, i));
    let words = ids.flatMap(id => UNITS[id].words);
    if (words.length < 20) words = words.concat(TRACKS[Store.state.age].flatMap(id => UNITS[id].words));
    return words;
  },
  start() {
    this.running = true; this.score = 0; this.left = 60; this.lock = false;
    this.nextQ();
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      this.left--;
      const t = document.getElementById('rushTime');
      if (t) { t.style.width = Math.max(0, this.left / 60 * 100) + '%'; t.parentElement.classList.toggle('low', this.left <= 10); }
      const n = document.getElementById('rushLeft');
      if (n) n.textContent = Math.max(0, this.left);
      if (this.left <= 0) this.end();
    }, 1000);
  },
  nextQ() {
    const w = U.pick(this.pool());
    this.cur = w;
    this.opts = U.shuffle([w].concat(Ex.distractors(w, 3)));
    this.lock = false;
    if (App.cur().name === 'rush') App.refresh();
  },
  answer(i, el) {
    if (!this.running || this.lock) return;
    const ok = this.opts[i] === this.cur;
    if (ok) {
      this.score++; LuSpeech.sfx('good'); this.lock = true;
      el.classList.add('right');
      setTimeout(() => this.nextQ(), 250);
    } else {
      this.left = Math.max(0, this.left - 3);
      LuSpeech.sfx('bad');
      el.classList.add('wrong');
      el.disabled = true;
    }
  },
  stop() { this.running = false; clearInterval(this.timer); },
  end() {
    this.stop();
    const res = Store.finish({ kind: 'rush', score: this.score });
    const achs = Store.checkAchievements();
    this.last = { score: this.score, best: res.best, xp: res.xp };
    if (App.cur().name === 'rush') App.refresh();
    LuSpeech.sfx('win');
    if (achs.length) setTimeout(() => UI.achievements(achs), 900);
  }
};
Screens.rush = () => {
  const st = Store.state;
  if (!Rush.running) {
    const last = Rush.last;
    Rush.last = null;
    return `<div class="screen rush">${header('Word Rush')}
      <div class="scroll center-col pad">
        ${last ? `<div class="confetti">${confetti(24)}</div>` : ''}
        <div class="res-mascot">${Mascot.svg({ pose: last ? 'cheer' : 'wow' })}</div>
        ${last ? `<h1 class="res-title">${last.best ? 'New record! 🏆' : "Time's up!"}</h1>
          <div class="res-stats"><div class="rs xp"><small>Score</small><b>🎯 ${last.score}</b></div><div class="rs acc"><small>Best</small><b>🏆 ${st.stats.rushBest}</b></div><div class="rs time"><small>Points</small><b>⚡ ${last.xp}</b></div></div>`
          : `<h1 class="res-title">Word Rush ⏱️</h1><p class="muted center">Match as many pictures to words as you can in 60 seconds!<br>Wrong answers cost 3 seconds.</p>
          <div class="chip gold">🏆 Best score: ${st.stats.rushBest}</div>`}
        <button class="btn big" data-act="rush-start">${last ? 'Play again' : 'Start!'}</button>
      </div></div>`;
  }
  return `<div class="screen rush playing">${header(`<span class="rush-score">🎯 ${Rush.score}</span>`, { right: `<span class="rush-left" id="rushLeft">${Rush.left}</span>` })}
    <div class="pad-x"><div class="pbar time ${Rush.left <= 10 ? 'low' : ''}"><i id="rushTime" style="width:${Rush.left / 60 * 100}%"></i></div></div>
    <div class="scroll center-col pad">
      <div class="card emoji-card pop rush-card"><div class="big-emoji">${Rush.cur.emoji}</div></div>
      <div class="opts list full">${Rush.opts.map((o, i) => `<button class="opt" data-act="rush-ans" data-i="${i}"><span class="opt-key">${'abcd'[i]}</span>${U.esc(o.en)}</button>`).join('')}</div>
    </div></div>`;
};
Actions['rush-start'] = () => { Rush.start(); };
Actions['rush-ans'] = (d, el) => Rush.answer(+d.i, el);

/* ---------- speaking practice ---------- */
Screens.speakList = () => `<div class="screen speak-list">${header('Speaking Practice')}
  <div class="scroll pad">
    <div class="card banner-card">${Mascot.svg({ head: true, pose: 'happy' })}<div><b>Talk with Lu!</b><small class="muted">${LuSpeech.canListen() ? 'Tap the microphone and answer in English.' : 'Say your answer out loud, then tap it.'}</small></div></div>
    ${DIALOGS.map(dl => `<button class="dialog-row" data-act="go" data-t="chat" data-p='${JSON.stringify({ id: dl.id })}'>
      <span class="d-ico">${dl.icon}</span><span class="u-txt"><b>${dl.title}</b><span>${dl.level} · ${dl.turns.length} questions</span></span>${ic('chevron')}</button>`).join('')}
    <div class="spacer"></div></div></div>`;

const Chat = { msgs: [], turn: 0, dl: null, listening: false, done: false, tries: 0 };
function fillName(s) { return s.replace(/\{name\}/g, U.name()); }
Screens.chat = (p) => {
  if (!Chat.dl || Chat.dl.id !== p.id) {
    Chat.dl = DIALOGS.find(d => d.id === p.id);
    Chat.msgs = []; Chat.turn = 0; Chat.done = false; Chat.tries = 0; Chat.listening = false;
    Chat.msgs.push({ who: 'lu', text: fillName(Chat.dl.turns[0].lu) });
  }
  const t = Chat.dl.turns[Chat.turn];
  const can = LuSpeech.canListen();
  const msgs = Chat.msgs.map(m => m.who === 'lu'
    ? `<div class="msg lu">${Mascot.svg({ head: true, pose: 'happy' })}<div class="bubble-msg">${U.esc(m.text)}<button class="sound-btn xs" data-act="say" data-t="${U.esc(m.text)}">${ic('speaker')}</button></div></div>`
    : m.who === 'me' ? `<div class="msg me"><div class="bubble-msg">${U.esc(m.text)}</div></div>`
      : `<div class="msg sys">${U.esc(m.text)}</div>`).join('');
  const bottom = Chat.done
    ? `<div class="chat-done"><div class="chip green">🎉 Conversation complete! +15 XP</div><button class="btn" data-act="back">Done</button></div>`
    : `<div class="hints"><small class="muted">${can ? 'You can say:' : 'Say it out loud, then tap your answer:'}</small>
        ${t.replies.map((r, i) => `<button class="hint-chip" data-act="chat-hint" data-i="${i}">${U.esc(fillName(r))}</button>`).join('')}</div>
       ${can ? `<div class="mic-row"><span class="wave">${'<i></i>'.repeat(5)}</span>
         <button class="mic ${Chat.listening ? 'on' : ''}" data-act="chat-mic" aria-label="Speak">${ic('mic')}</button>
         <span class="wave">${'<i></i>'.repeat(5)}</span></div><div class="mic-label">${Chat.listening ? 'Listening…' : 'Tap to speak'}</div>` : ''}`;
  return `<div class="screen chat">${header(Chat.dl.title, { sub: Chat.done ? 'Finished' : `${Chat.turn + 1} / ${Chat.dl.turns.length}` })}
    <div class="scroll pad chat-body" id="chatBody">${msgs}</div>
    <div class="chat-foot">${bottom}</div></div>`;
};
Screens.chatLeave = () => { Chat.dl = null; };
Screens.rushLeave = () => { Rush.stop(); Rush.last = null; };
Screens.chatAfter = () => {
  const b = document.getElementById('chatBody');
  if (b) b.scrollTop = b.scrollHeight;
  const last = Chat.msgs[Chat.msgs.length - 1];
  if (last && last.who === 'lu' && !last.spoken) { last.spoken = true; setTimeout(() => LuSpeech.speak(last.text), 250); }
};
function chatAnswer(text) {
  const t = Chat.dl.turns[Chat.turn];
  let ok = t.accept === 'any';
  if (!ok) {
    const n = LuSpeech.normalize(text);
    ok = t.accept.some(k => (' ' + n + ' ').includes(' ' + LuSpeech.normalize(k) + ' ')) ||
      t.replies.some(r => LuSpeech.similarity(fillName(r), text) >= 0.55);
  }
  if (!ok && Chat.tries < 1) {
    Chat.tries++;
    Chat.msgs.push({ who: 'me', text });
    Chat.msgs.push({ who: 'lu', text: `Hmm, try again! You can say: “${fillName(t.replies[0])}”` });
    App.refresh();
    return;
  }
  Chat.tries = 0;
  Chat.msgs.push({ who: 'me', text });
  Store.spoke();
  Chat.turn++;
  if (Chat.turn >= Chat.dl.turns.length) {
    Chat.done = true;
    Chat.turn = Chat.dl.turns.length - 1;
    Store.finish({ kind: 'dialog', correct: 1, total: 1 });
    LuSpeech.sfx('win');
    const achs = Store.checkAchievements();
    if (achs.length) setTimeout(() => UI.achievements(achs), 900);
  } else {
    LuSpeech.sfx('good');
    Chat.msgs.push({ who: 'lu', text: (ok ? U.pick(['Great! ', 'Nice! ', 'Cool! ', '']) : 'Good try! ') + fillName(Chat.dl.turns[Chat.turn].lu) });
  }
  App.refresh();
}
Actions['chat-hint'] = (d) => {
  const t = Chat.dl.turns[Chat.turn];
  const text = fillName(t.replies[+d.i]);
  if (LuSpeech.canListen()) { LuSpeech.speak(text); UI.toast('Now tap 🎤 and say it!'); }
  else chatAnswer(text);
};
Actions['chat-mic'] = () => {
  if (Chat.listening) return;
  Chat.listening = true;
  App.refresh();
  LuSpeech.listen((res, err) => {
    Chat.listening = false;
    if (App.cur().name !== 'chat') return;
    if (!res) { App.refresh(); UI.toast(err === 'unavailable' ? 'Speech recognition is not available' : "I didn't hear you. Try again!"); return; }
    chatAnswer(res[0]);
  }, 'Answer Lu in English');
};

/* ---------- quests ---------- */
Screens.quests = () => {
  const st = Store.state;
  const d = Store.day();
  const qs = Store.quests();
  const allClaimed = qs.every(q => q.claimed);
  const goalPct = Math.min(100, Math.round(100 * d.lessons / st.dailyGoal));
  const now = new Date();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const hrs = Math.floor((midnight - now) / 3600000), mins = Math.floor((midnight - now) / 60000) % 60;
  const adventures = ACHIEVEMENTS.filter(a => !st.ach[a.id]).slice(0, 4);
  return `<div class="screen quests">
    <header class="topbar"><div class="hdr-title left">Quests</div>${coinPill()}</header>
    <div class="scroll pad">
      <div class="card goal-card">
        <div class="ring" style="--p:${goalPct}"><span>${Math.min(d.lessons, st.dailyGoal)}/${st.dailyGoal}</span></div>
        <div><b>Daily Goal</b><small class="muted">${goalPct >= 100 ? 'Goal complete! Amazing! 🎉' : `Finish ${st.dailyGoal} lesson${st.dailyGoal > 1 ? 's' : ''} today`}</small></div>
        ${Mascot.svg({ head: true, pose: goalPct >= 100 ? 'cheer' : 'happy' })}
      </div>
      <div class="sec-head"><h3>Daily Quests</h3><small class="muted">⏳ ${hrs}h ${mins}m left</small></div>
      <div class="card quest-list">${qs.map(q => `<div class="quest">
        <span class="q-ico">${q.icon}</span>
        <div class="q-mid"><b>${q.title}</b><div class="pbar sm"><i style="width:${Math.round(100 * q.value / q.target)}%"></i></div><small class="muted">${q.value} / ${q.target}</small></div>
        ${q.claimed ? '<span class="claimed">✅</span>' : q.done ? `<button class="btn sm gold" data-act="claim" data-v="${q.id}">Claim</button>` : `<span class="reward"><span class="coin">●</span>${q.reward}</span>`}
      </div>`).join('')}
        <div class="quest chest ${allClaimed && !d.bonus ? 'ready' : ''}">
          <span class="q-ico">${d.bonus ? '📭' : '🎁'}</span><div class="q-mid"><b>Bonus chest</b><small class="muted">Complete all 3 quests</small></div>
          ${d.bonus ? '<span class="claimed">✅</span>' : allClaimed ? '<button class="btn sm gold" data-act="claim-bonus">Open</button>' : '<span class="reward"><span class="coin">●</span>30</span>'}
        </div></div>
      <div class="sec-head"><h3>Adventure Quests</h3><button class="link" data-act="go" data-t="achievements">All badges</button></div>
      <div class="card quest-list">${adventures.length ? adventures.map(a => {
        const v = Math.min(a.target, Store.statValue(a.stat));
        return `<div class="quest"><span class="hex sm" style="--c:${a.color}"><span>${a.icon}</span></span>
          <div class="q-mid"><b>${a.title}</b><small class="muted">${a.desc}</small><div class="pbar sm"><i style="width:${Math.round(100 * v / a.target)}%"></i></div></div><small class="muted">${v}/${a.target}</small></div>`;
      }).join('') : '<p class="center muted">You unlocked every badge! 👑</p>'}</div>
      <div class="spacer"></div>
    </div>
    ${tabbar('quests')}
  </div>`;
};
Actions.claim = (d) => {
  const n = Store.claim(d.v);
  if (n) { LuSpeech.sfx('coin'); UI.toast(`+${n} coins! 🪙`); }
  const achs = Store.checkAchievements();
  App.refresh();
  if (achs.length) UI.achievements(achs);
};
Actions['claim-bonus'] = () => {
  const n = Store.claimBonus();
  if (n) { LuSpeech.sfx('win'); UI.toast(`🎁 Bonus chest: +${n} coins!`); }
  App.refresh();
};

/* ---------- achievements ---------- */
Screens.achievements = () => {
  const st = Store.state;
  const got = ACHIEVEMENTS.filter(a => st.ach[a.id]).length;
  return `<div class="screen achievements">${header('Achievements')}
    <div class="scroll pad">
      <div class="ach-top"><div class="confetti small">${confetti(14)}</div><div class="trophy">🏆</div><h2>${got ? 'Great Job!' : "Let's go!"}</h2>
        <p class="muted">You've unlocked ${got} of ${ACHIEVEMENTS.length} badges</p></div>
      <div class="ach-grid">${ACHIEVEMENTS.map(a => `<button class="ach ${st.ach[a.id] ? '' : 'locked'}" data-act="ach-info" data-v="${a.id}">
        <span class="hex" style="--c:${a.color}"><span>${a.icon}</span></span><b>${a.title}</b></button>`).join('')}</div>
      <div class="spacer"></div></div></div>`;
};
Actions['ach-info'] = (d) => {
  const a = ACHIEVEMENTS.find(x => x.id === d.v);
  const v = Math.min(a.target, Store.statValue(a.stat));
  const got = Store.state.ach[a.id];
  UI.sheet(`<div class="ach-pop"><div class="hex big ${got ? '' : 'locked'}" style="--c:${a.color}"><span>${a.icon}</span></div>
    <h3 class="sheet-title">${a.title}</h3><p class="muted">${a.desc}</p>
    ${got ? `<div class="chip green">Unlocked on ${got}</div>` : `<div class="pbar"><i style="width:${Math.round(100 * v / a.target)}%"></i></div><p class="small muted">${v} / ${a.target}</p>`}
    <button class="btn" data-act="sheet-close">OK</button></div>`);
};

/* ---------- profile ---------- */
Screens.profile = () => {
  const st = Store.state;
  const lv = Store.level();
  const unitsDone = Object.keys(UNITS).filter(id => Store.unitPassed(id)).length;
  const menu = [['progress', '📈', 'My Progress'], ['achievements', '🏅', 'Achievements'], ['wardrobe', '🎩', "Lu's Wardrobe"], ['settings', '⚙️', 'Settings']];
  return `<div class="screen profile">
    <header class="topbar"><div class="hdr-title left">Profile</div><button class="icon-btn" data-act="go" data-t="settings" aria-label="Settings">${ic('gear')}</button></header>
    <div class="scroll pad">
      <div class="profile-top">
        <button class="avatar" data-act="go" data-t="wardrobe">${Mascot.svg({ head: true, pose: 'happy' })}<span class="av-badge">${ic('edit')}</span></button>
        <button class="pname" data-act="edit-name">${U.esc(U.name())} ${ic('edit')}</button>
        <div class="chip blue">Level ${lv.lvl} · ${AGES[st.age].icon} ${AGES[st.age].name}</div>
        <div class="lv-bar"><div class="pbar"><i style="width:${Math.round(100 * lv.into / lv.need)}%"></i></div><small class="muted">${lv.into} / ${lv.need} XP to level ${lv.lvl + 1}</small></div>
      </div>
      <div class="card stats3">
        <div><span>🔥</span><b>${st.streak}</b><small>Day Streak</small></div>
        <div><span>⭐</span><b>${st.xp}</b><small>Points</small></div>
        <div><span>👑</span><b>${unitsDone}</b><small>Units</small></div>
      </div>
      <div class="card menu">${menu.map(([t, icon, label]) => `<button class="menu-row" data-act="go" data-t="${t}"><span class="m-ico">${icon}</span><b>${label}</b>${ic('chevron')}</button>`).join('')}</div>
      <div class="spacer"></div>
    </div>
    ${tabbar('profile')}
  </div>`;
};
Actions['edit-name'] = () => {
  UI.sheet(`<h3 class="sheet-title">Your name</h3><input id="nameEdit" class="type-in" maxlength="20" value="${U.esc(Store.state.name)}" placeholder="Your name">
    <button class="btn" data-act="save-name">Save</button>`);
  setTimeout(() => { const i = document.getElementById('nameEdit'); if (i) i.focus(); }, 100);
};
Actions['save-name'] = () => {
  Store.state.name = (document.getElementById('nameEdit').value || '').trim().slice(0, 20);
  Store.save();
  UI.closeSheet();
  App.refresh();
};

/* ---------- my progress ---------- */
Screens.progress = () => {
  const st = Store.state;
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const key = Store.today(-i);
    const dt = new Date(); dt.setDate(dt.getDate() - i);
    days.push({ label: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()], xp: st.history[key] || 0, today: i === 0 });
  }
  const max = Math.max(20, ...days.map(d => d.xp));
  const acc = st.stats.answered ? Math.round(100 * st.stats.correct / st.stats.answered) : 0;
  const tiles = [['⚡', st.xp, 'Total XP'], ['📘', st.stats.lessonsDone, 'Lessons'], ['📖', Object.keys(st.words).length, 'Words learned'], ['🎯', acc + '%', 'Accuracy'],
    ['🎤', st.stats.speaking, 'Times spoken'], ['🔥', st.bestStreak, 'Best streak'], ['🏆', st.stats.testsPassed, 'Tests passed'], ['🗺️', st.stats.questsDone, 'Quests done']];
  const tracks = Object.entries(AGES).map(([id, a]) => {
    const rows = TRACKS[id].map((u, i) => { const pr = Store.unitProgress(u); return `<div class="tp-row"><span>${UNITS[u].icon}</span><small>${U.esc(UNITS[u].title)}</small><div class="pbar sm"><i style="width:${Math.round(100 * pr.done / pr.total)}%;background:${unitColor(id, i)}"></i></div></div>`; }).join('');
    return `<div class="card"><b>${a.icon} ${a.name}</b>${rows}</div>`;
  }).join('');
  return `<div class="screen progress">${header('My Progress')}
    <div class="scroll pad">
      <div class="card chart"><b>This week</b><div class="bars">${days.map(d => `<div class="bar-col ${d.today ? 'today' : ''}"><small>${d.xp || ''}</small><i style="height:${Math.round(100 * d.xp / max)}%"></i><span>${d.label}</span></div>`).join('')}</div></div>
      <div class="tile-grid">${tiles.map(([i, v, l]) => `<div class="tile-stat"><span>${i}</span><b>${v}</b><small>${l}</small></div>`).join('')}</div>
      <h3 class="sec">Courses</h3>${tracks}
      <div class="spacer"></div></div></div>`;
};

/* ---------- wardrobe ---------- */
Screens.wardrobe = () => {
  const st = Store.state;
  return `<div class="screen wardrobe">${header("Lu's Wardrobe", { right: coinPill() })}
    <div class="scroll pad">
      <div class="ward-stage">${Mascot.svg({ pose: 'wave' })}</div>
      <p class="muted center">Earn coins with lessons and quests, then dress up Lu!</p>
      <div class="ward-grid">${WARDROBE.map(w => {
        const owned = st.owned[w.id];
        const on = st.wear === w.id;
        return `<button class="ward ${on ? 'on' : ''} ${owned ? 'owned' : ''}" data-act="ward" data-v="${w.id}">
          ${Mascot.svg({ head: true, acc: w.id })}<b>${w.name}</b>
          <small>${on ? '✓ Wearing' : owned ? 'Owned' : `<span class="coin">●</span>${w.price}`}</small></button>`;
      }).join('')}</div>
      <div class="spacer"></div></div></div>`;
};
Actions.ward = (d) => {
  const st = Store.state;
  const item = WARDROBE.find(w => w.id === d.v);
  if (st.owned[item.id]) { Store.wear(item.id); LuSpeech.sfx('tap'); App.refresh(); return; }
  if (st.coins < item.price) { UI.toast(`You need ${item.price - st.coins} more coins 🪙`); return; }
  UI.confirm(`Buy ${item.name}?`, `It costs ${item.price} coins. You have ${st.coins}.`, 'Buy it!', () => {
    Store.buy(item.id);
    LuSpeech.sfx('coin');
    const achs = Store.checkAchievements();
    App.refresh();
    if (achs.length) UI.achievements(achs);
  }, 'Not now');
};

/* ---------- settings ---------- */
Screens.settings = () => {
  const st = Store.state;
  const sel = (act, cur, opts) => `<div class="seg-row">${opts.map(([v, l]) => `<button class="seg ${String(cur) === String(v) ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const tog = (key, label) => `<button class="set-row" data-act="toggle" data-v="${key}"><b>${label}</b><span class="switch ${st.settings[key] ? 'on' : ''}"><i></i></span></button>`;
  return `<div class="screen settings">${header('Settings')}
    <div class="scroll pad">
      <h3 class="sec">Learner</h3>
      <div class="card">${Object.entries(AGES).map(([id, a]) => `<button class="set-row" data-act="set-age" data-v="${id}"><span class="m-ico">${a.icon}</span><b>${a.name}<small class="muted"> · ${a.ages}</small></b><span class="radio ${st.age === id ? 'on' : ''}"></span></button>`).join('')}</div>
      <h3 class="sec">Translation language</h3>
      <div class="card">${Object.entries(LANGS).map(([id, l]) => `<button class="set-row" data-act="set-lang" data-v="${id}"><span class="m-ico">${l.flag}</span><b dir="auto">${l.name}</b><span class="radio ${st.lang === id ? 'on' : ''}"></span></button>`).join('')}</div>
      <h3 class="sec">Daily goal</h3>
      <div class="card">${sel('set-goal', st.dailyGoal, [[1, '1'], [2, '2'], [3, '3'], [5, '5']])}<small class="muted">lessons per day</small></div>
      <h3 class="sec">Sound</h3>
      <div class="card">
        ${tog('sfx', 'Sound effects')}
        ${tog('showTr', 'Show translations')}
        <div class="set-row col"><b>Voice speed</b>${sel('set-rate', st.settings.rate, [[0.7, '🐢 Slow'], [0.8, 'Gentle'], [0.95, 'Normal'], [1.1, '🐇 Fast']])}
          <button class="btn ghost sm" data-act="say" data-t="Hello! I am Lu. Let's learn English!">${ic('speaker')} Test voice</button></div>
      </div>
      <h3 class="sec">About</h3>
      <div class="card about">${Mascot.svg({ head: true })}<div><b>LuLearn</b><small class="muted">Version 1.0.0 · Learn English step by step.<br>Works offline. Your progress is saved on this device.</small></div></div>
      <button class="btn ghost danger" data-act="reset">Reset all progress</button>
      <div class="spacer"></div></div></div>`;
};
Actions['set-age'] = (d) => {
  const s = Store.state;
  s.age = d.v;
  s.settings.rate = d.v === 'kids' ? 0.8 : (s.settings.rate === 0.8 ? 0.95 : s.settings.rate);
  Store.save();
  App.refresh();
  UI.toast(`${AGES[d.v].icon} Switched to ${AGES[d.v].name}`);
};
Actions['set-lang'] = (d) => { Store.state.lang = d.v; Store.save(); App.refresh(); };
Actions['set-goal'] = (d) => { Store.state.dailyGoal = +d.v; Store.save(); App.refresh(); };
Actions['set-rate'] = (d) => { Store.state.settings.rate = +d.v; Store.save(); App.refresh(); LuSpeech.speak('This is my voice.'); };
Actions.toggle = (d) => { Store.state.settings[d.v] = !Store.state.settings[d.v]; Store.save(); App.refresh(); };
Actions.reset = () => UI.confirm('Reset everything?', 'All XP, coins, lessons and badges will be deleted. This cannot be undone.', 'Reset', () => {
  Store.reset();
  App.stack = [{ name: 'welcome', params: {} }];
  App.render();
});

document.addEventListener('DOMContentLoaded', () => App.init());

/* Voice (text-to-speech), listening (speech-to-text) and sound effects.
 * Inside the Android app the native bridge `LuAndroid` is used; in a browser the Web Speech API is the fallback. */
'use strict';

const LuSpeech = (function () {
  const native = typeof window.LuAndroid !== 'undefined';
  let listenCb = null;
  let webRec = null;
  let voice = null;

  function pickVoice() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices();
    voice = vs.find(v => /en[-_]US/i.test(v.lang) && /female|samantha|google/i.test(v.name)) ||
      vs.find(v => /en[-_](US|GB)/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
  }
  if (!native && window.speechSynthesis) {
    pickVoice();
    speechSynthesis.onvoiceschanged = pickVoice;
  }

  function cleanForSpeech(text) {
    // Emojis are not read aloud; the "___" blank is read as a pause.
    return String(text).replace(/_{2,}/g, ', blank, ')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').trim();
  }

  function rate(slow) {
    const base = (typeof Store !== 'undefined' && Store.state.settings.rate) || 0.95;
    return slow ? Math.max(0.45, base * 0.6) : base;
  }

  function speak(text, slow) {
    const t = cleanForSpeech(text);
    if (!t) return;
    if (native) { try { LuAndroid.speak(t, rate(slow)); } catch (e) { /* ignore */ } return; }
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'en-US';
    if (voice) u.voice = voice;
    u.rate = rate(slow);
    speechSynthesis.speak(u);
  }

  function stop() {
    if (native) { try { LuAndroid.stopSpeaking(); } catch (e) { /* ignore */ } return; }
    if (window.speechSynthesis) speechSynthesis.cancel();
  }

  function canListen() {
    if (native) { try { return LuAndroid.canListen(); } catch (e) { return false; } }
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  /** cb(results:string[] | null, error?:string) */
  function listen(cb, prompt) {
    stop();
    listenCb = cb;
    if (native) { LuAndroid.listen(prompt || 'Say it in English'); return; }
    const R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) { finish(null, 'unavailable'); return; }
    webRec = new R();
    webRec.lang = 'en-US';
    webRec.maxAlternatives = 5;
    webRec.interimResults = false;
    let got = false;
    webRec.onresult = (e) => {
      got = true;
      const res = [];
      for (let i = 0; i < e.results[0].length; i++) res.push(e.results[0][i].transcript);
      finish(res);
    };
    webRec.onerror = (e) => { got = true; finish(null, e.error || 'error'); };
    webRec.onend = () => { if (!got) finish(null, 'no-speech'); };
    try { webRec.start(); } catch (e) { finish(null, 'error'); }
  }

  function finish(res, err) {
    const cb = listenCb;
    listenCb = null;
    if (cb) cb(res, err);
  }

  // Called by the Android bridge.
  function _onResult(list) { finish(Array.isArray(list) ? list : [String(list)]); }
  function _onError(code) { finish(null, code || 'error'); }

  /* ---------- text matching ---------- */
  const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const CONTRACTIONS = {
    "i'm": 'i am', "you're": 'you are', "it's": 'it is', "what's": 'what is', "that's": 'that is', "he's": 'he is',
    "she's": 'she is', "let's": 'let us', "don't": 'do not', "doesn't": 'does not', "can't": 'cannot', "i'd": 'i would',
    "i'll": 'i will', "we're": 'we are', "they're": 'they are', "isn't": 'is not', "aren't": 'are not', "where's": 'where is',
    "here's": 'here is', "we'll": 'we will', "o'clock": 'oclock'
  };

  function normalize(s) {
    s = String(s).toLowerCase().replace(/[’‘`]/g, "'");
    s = s.replace(/[a-z]+'[a-z]+/g, m => CONTRACTIONS[m] || m.replace("'", ''));
    s = s.replace(/-/g, ' ').replace(/[^a-z0-9 ]/g, ' ');
    s = s.replace(/\b\d+\b/g, d => NUM[+d] || d);
    return s.replace(/\s+/g, ' ').trim();
  }

  function lev(a, b) {
    const m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    let prev = new Array(n + 1);
    for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[n];
  }

  function similarity(a, b) {
    a = normalize(a); b = normalize(b);
    if (!a && !b) return 1;
    if (a === b) return 1;
    return 1 - lev(a, b) / Math.max(a.length, b.length);
  }

  function bestScore(heard, target) {
    let best = 0;
    (heard || []).forEach(h => { best = Math.max(best, similarity(h, target)); });
    return best;
  }

  /* ---------- sound effects (generated, no files needed) ---------- */
  let ctx = null;
  function tone(freq, start, dur, type, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, ctx.currentTime + start + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(ctx.currentTime + start);
    o.stop(ctx.currentTime + start + dur + 0.05);
  }
  function sfx(kind) {
    if (typeof Store !== 'undefined' && !Store.state.settings.sfx) return;
    try {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      if (kind === 'good') { tone(784, 0, 0.15, 'sine', 0.22); tone(1175, 0.1, 0.25, 'sine', 0.22); }
      else if (kind === 'bad') { tone(220, 0, 0.18, 'square', 0.07); tone(165, 0.12, 0.25, 'square', 0.07); }
      else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.2)); }
      else if (kind === 'coin') { tone(988, 0, 0.08, 'square', 0.08); tone(1319, 0.07, 0.25, 'square', 0.08); }
      else if (kind === 'tap') { tone(660, 0, 0.05, 'sine', 0.08); }
      else if (kind === 'flip') { tone(440, 0, 0.06, 'triangle', 0.1); tone(560, 0.05, 0.08, 'triangle', 0.1); }
    } catch (e) { /* audio not available */ }
    if (kind === 'bad') vibrate(120);
  }

  function vibrate(ms) {
    if (native) { try { LuAndroid.vibrate(ms); } catch (e) { /* ignore */ } }
    else if (navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }
  }

  return { native, speak, stop, canListen, listen, _onResult, _onError, normalize, similarity, bestScore, sfx, vibrate };
})();

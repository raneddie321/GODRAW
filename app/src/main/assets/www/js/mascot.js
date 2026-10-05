/* Lu the cat - drawn as inline SVG so it stays crisp at every size and works offline. */
'use strict';

const Mascot = (function () {
  const INK = '#5B3410';
  const FUR = '#F7A23B';
  const STRIPE = '#D9761A';

  function arm(x1, y1, x2, y2) {
    return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${INK}" stroke-width="24" stroke-linecap="round"/>` +
      `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${FUR}" stroke-width="17" stroke-linecap="round"/>` +
      `<circle cx="${x2}" cy="${y2}" r="5" fill="#FFE3C2"/>`;
  }

  function eyes(pose) {
    if (pose === 'cheer') {
      return `<g stroke="#2B1A10" stroke-width="5" fill="none" stroke-linecap="round">
        <path d="M63 92 Q76 77 89 92"/><path d="M111 92 Q124 77 137 92"/></g>`;
    }
    const look = pose === 'think' ? -3 : 2;
    let s = '';
    [76, 124].forEach(cx => {
      s += `<ellipse cx="${cx}" cy="89" rx="13" ry="15" fill="#fff" stroke="${INK}" stroke-width="3"/>` +
        `<circle cx="${cx + look}" cy="${pose === 'think' ? 86 : 91}" r="8.5" fill="#2B1A10"/>` +
        `<circle cx="${cx + look + 3}" cy="${pose === 'think' ? 82 : 87}" r="3" fill="#fff"/>`;
    });
    return s;
  }

  function brows(pose) {
    const g = (d) => `<path d="${d}" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    if (pose === 'think') return g('M62 67 Q76 58 90 67') + g('M110 71 L137 69');
    if (pose === 'sad') return g('M64 72 L88 66') + g('M136 72 L112 66');
    if (pose === 'wow') return g('M64 64 Q76 56 88 64') + g('M112 64 Q124 56 136 64');
    return '';
  }

  function mouth(pose) {
    if (pose === 'cheer' || pose === 'wave') {
      return `<path d="M85 118 Q100 142 115 118 Z" fill="#9B2C2C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` +
        `<path d="M92 128 Q100 136 108 128 Q100 124 92 128 Z" fill="#FF8FA3"/>`;
    }
    if (pose === 'wow') return `<ellipse cx="100" cy="125" rx="7" ry="9" fill="#9B2C2C" stroke="${INK}" stroke-width="3"/>`;
    if (pose === 'sad') return `<path d="M88 127 Q100 117 112 127" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    if (pose === 'think') return `<path d="M92 122 Q102 118 110 123" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    return `<path d="M100 113 v4 M88 117 Q94 125 100 117 Q106 125 112 117" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }

  function accessory(acc, layer) {
    // layer 'back' is drawn before the head, 'front' after it.
    switch (acc) {
      case 'cap':
        if (layer !== 'front') return '';
        return `<path d="M68 50 v13 q32 15 64 0 v-13" fill="#1F2A5A" stroke="#0E1530" stroke-width="3"/>
          <path d="M44 44 L100 20 L156 44 L100 66 Z" fill="#26346E" stroke="#0E1530" stroke-width="3" stroke-linejoin="round"/>
          <path d="M100 43 L142 52 L144 78" stroke="#FFC53D" stroke-width="4" fill="none" stroke-linecap="round"/>
          <circle cx="144" cy="80" r="6" fill="#FFC53D" stroke="#B7791F" stroke-width="2"/>
          <circle cx="100" cy="43" r="5" fill="#FFC53D"/>`;
      case 'crown':
        if (layer !== 'front') return '';
        return `<path d="M64 48 L68 14 L86 32 L100 6 L114 32 L132 14 L136 48 Z" fill="#FFC53D" stroke="#B7791F" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="100" cy="36" r="5" fill="#EF4444"/><circle cx="80" cy="40" r="4" fill="#3B82F6"/><circle cx="120" cy="40" r="4" fill="#22C55E"/>`;
      case 'party':
        if (layer !== 'front') return '';
        return `<path d="M80 44 L106 6 L128 40 Z" fill="#FF5FA2" stroke="#9D174D" stroke-width="3" stroke-linejoin="round"/>
          <path d="M90 30 L116 24 M97 20 L111 17" stroke="#FFE066" stroke-width="5" stroke-linecap="round"/>
          <circle cx="106" cy="8" r="7" fill="#FFE066" stroke="#B7791F" stroke-width="2"/>`;
      case 'glasses':
        if (layer !== 'front') return '';
        return `<g fill="#1E1E2E" stroke="#111" stroke-width="3"><rect x="57" y="76" width="38" height="27" rx="11"/><rect x="105" y="76" width="38" height="27" rx="11"/></g>
          <path d="M95 86 h10" stroke="#111" stroke-width="4"/>
          <path d="M64 82 l10 0 M112 82 l10 0" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
      case 'bow':
        if (layer !== 'front') return '';
        return `<path d="M146 36 L126 24 L128 50 Z" fill="#FF5FA2" stroke="#9D174D" stroke-width="3" stroke-linejoin="round"/>
          <path d="M146 36 L166 22 L166 48 Z" fill="#FF5FA2" stroke="#9D174D" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="146" cy="36" r="6" fill="#FF8FC0" stroke="#9D174D" stroke-width="3"/>`;
      case 'headphones':
        if (layer === 'back') return `<path d="M38 96 Q36 22 100 22 Q164 22 162 96" stroke="#1B4FB0" stroke-width="11" fill="none"/>`;
        return `<rect x="26" y="78" width="22" height="38" rx="10" fill="#2F6FDE" stroke="#1B4FB0" stroke-width="3"/>
          <rect x="152" y="78" width="22" height="38" rx="10" fill="#2F6FDE" stroke="#1B4FB0" stroke-width="3"/>`;
      case 'wizard':
        if (layer !== 'front') return '';
        return `<path d="M52 50 Q100 64 148 50 L112 4 Q104 -2 98 8 Z" fill="#6D4AFF" stroke="#3B1FA8" stroke-width="3" stroke-linejoin="round"/>
          <path d="M50 50 Q100 66 150 50" stroke="#3B1FA8" stroke-width="6" fill="none" stroke-linecap="round"/>
          <text x="92" y="40" font-size="16">⭐</text><text x="114" y="28" font-size="10">✨</text>`;
      default: return '';
    }
  }

  function head(pose, acc) {
    return `
      ${accessory(acc, 'back')}
      <path d="M46 72 L50 16 L94 46 Z" fill="${FUR}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M57 60 L59 31 L82 48 Z" fill="#FFB3A7"/>
      <path d="M154 72 L150 16 L106 46 Z" fill="${FUR}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M143 60 L141 31 L118 48 Z" fill="#FFB3A7"/>
      <ellipse cx="100" cy="93" rx="67" ry="57" fill="${FUR}" stroke="${INK}" stroke-width="4"/>
      <path d="M100 38 v16 M85 41 l4 13 M115 41 l-4 13" stroke="${STRIPE}" stroke-width="6" stroke-linecap="round"/>
      <path d="M35 86 h14 M37 99 h11 M165 86 h-14 M163 99 h-11" stroke="${STRIPE}" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="88" cy="115" rx="20" ry="15" fill="#FFF3E2"/>
      <ellipse cx="112" cy="115" rx="20" ry="15" fill="#FFF3E2"/>
      <ellipse cx="56" cy="111" rx="10" ry="6" fill="#FF8C8C" opacity=".5"/>
      <ellipse cx="144" cy="111" rx="10" ry="6" fill="#FF8C8C" opacity=".5"/>
      ${eyes(pose)}${brows(pose)}
      <path d="M93 106 h14 l-7 8 z" fill="#FF7A93" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      ${mouth(pose)}
      <g stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".55">
        <path d="M28 110 L60 113 M30 124 L60 119 M172 110 L140 113 M170 124 L140 119"/></g>
      ${accessory(acc, 'front')}
      ${pose === 'think' ? `<text x="160" y="40" font-size="40" font-weight="900" fill="#FF5A36" font-family="Nunito, sans-serif">?</text>` : ''}`;
  }

  function body(pose) {
    let arms;
    if (pose === 'cheer') arms = arm(66, 168, 24, 116) + arm(134, 168, 176, 116);
    else if (pose === 'wave') arms = arm(64, 172, 50, 206) + arm(134, 168, 172, 128);
    else if (pose === 'think') arms = arm(64, 172, 50, 206);
    else arms = arm(64, 172, 50, 206) + arm(136, 172, 150, 206);
    return `
      <path d="M146 212 Q196 208 186 160" stroke="${INK}" stroke-width="18" fill="none" stroke-linecap="round"/>
      <path d="M146 212 Q196 208 186 160" stroke="${FUR}" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="M52 228 Q50 160 100 156 Q150 160 148 228 Z" fill="#fff" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M72 162 L66 228 M128 162 L134 228" stroke="#2F6FDE" stroke-width="9"/>
      <path d="M92 176 h16" stroke="#C7D7F5" stroke-width="4" stroke-linecap="round"/>
      ${arms}`;
  }

  /** opts: pose ('happy','cheer','think','sad','wow','wave'), acc (accessory id), head (bool) */
  function svg(opts) {
    opts = opts || {};
    const pose = opts.pose || 'happy';
    const acc = opts.acc === undefined ? (typeof Store !== 'undefined' ? Store.state.wear : 'cap') : opts.acc;
    if (opts.head) {
      return `<svg class="mascot" viewBox="18 0 164 162" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${head(pose, acc)}</svg>`;
    }
    const chin = pose === 'think' ? `<path d="M140 190 Q150 160 124 146" stroke="${INK}" stroke-width="22" fill="none" stroke-linecap="round"/><path d="M140 190 Q150 160 124 146" stroke="${FUR}" stroke-width="15" fill="none" stroke-linecap="round"/>` : '';
    return `<svg class="mascot" viewBox="0 0 200 228" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body(pose)}${head(pose, acc)}${chin}</svg>`;
  }

  return { svg };
})();

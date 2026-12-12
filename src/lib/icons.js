// Small hand-inked icons for the game UI, returned as SVG strings. All artwork is original to Basil Garden.

const svg = (inner, vb = '0 0 32 32') =>
  `<svg viewBox="${vb}" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;

const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n)).join('');
const soil = '<path d="M5 27.5Q16 24 27 27.5" stroke-width="2"/>';
const leafL = (x, y, s = 1) => `<path d="M${x} ${y}q${-7 * s} ${-1 * s} ${-9 * s} ${-7 * s}q${7 * s} 0 ${9 * s} ${7 * s}Z" fill="#9fdc8f"/>`;
const leafR = (x, y, s = 1) => `<path d="M${x} ${y}q${7 * s} ${-1 * s} ${9 * s} ${-7 * s}q${-7 * s} 0 ${-9 * s} ${7 * s}Z" fill="#9fdc8f"/>`;
const flower = (cx, cy, r, petal) =>
  `<g transform="translate(${cx} ${cy})">${ring(5, a => `<circle cy="${-r}" r="${r * .72}" transform="rotate(${a})" fill="${petal}"/>`)}<circle r="${r * .55}" fill="#ffd84a"/></g>`;

/** The six growth stages, drawn small. `petal` tints the bud and blooms. */
export function stageIcon(i, petal = '#ffc2dc') {
  switch (i) {
    case 0: return svg(`${soil}<ellipse cx="16" cy="22" rx="5" ry="3.6" transform="rotate(-18 16 22)" fill="#c99d6b"/><path d="M13.5 21.5q2.5 -2 5 0" stroke-width="1.4"/>`);
    case 1: return svg(`${soil}<path d="M16 26V17"/>${leafL(16, 18, .8)}${leafR(16, 18, .8)}`);
    case 2: return svg(`${soil}<path d="M16 26V9"/>${leafL(16, 22)}${leafR(16, 17)}${leafL(16, 12, .7)}`);
    case 3: return svg(`${soil}<path d="M16 26V13"/>${leafL(16, 22)}${leafR(16, 19)}<path d="M16 15c-5 -3 -5 -9 0 -12c5 3 5 9 0 12Z" fill="${petal}"/>`);
    case 4: return svg(`${soil}<path d="M16 26V15"/>${leafL(16, 23)}${leafR(16, 20)}${flower(16, 10, 4.2, petal)}`);
    default: return svg(`${soil}<path d="M16 26V15"/>${leafL(16, 23)}${leafR(16, 20)}${flower(16, 10, 4.6, petal)}<path d="M27 4l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#cdb8ff" stroke-width="1.4"/><path d="M5 6l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7Z" fill="#cdb8ff" stroke-width="1.2"/>`);
  }
}

export const ICON = {
  seed: svg('<path d="M16 4C23 9 25 18 21 24C18 28 14 28 11 24C7 18 9 9 16 4Z" fill="#d9b07a"/><path d="M16 9C14 14 14 19 16 24" stroke-width="1.6"/><path d="M13 11q-1 3 0 5" stroke="#fff3dc" stroke-width="1.6"/>'),
  book: svg('<path d="M4 7C8 5 12 5 16 8C20 5 24 5 28 7V26C24 24 20 24 16 27C12 24 8 24 4 26Z" fill="#f4e8d0"/><path d="M16 8V27"/><path d="M9 20c0 -4 2 -7 3.5 -8c1 2.4 .6 5.6 -3.5 8Z" fill="#9fdc8f" stroke-width="1.4"/><circle cx="22" cy="14.5" r="2.8" fill="#ffc2dc" stroke-width="1.4"/><path d="M22 17.3V22" stroke-width="1.4"/>'),
  joy: svg('<circle cx="16" cy="16" r="11.5" fill="#ffe27a"/><path d="M11 18q5 4.5 10 0"/><circle cx="12" cy="13" r="1.4" fill="currentColor"/><circle cx="20" cy="13" r="1.4" fill="currentColor"/><circle cx="9.5" cy="17.5" r="1.6" fill="#ffb0a0" stroke="none"/><circle cx="22.5" cy="17.5" r="1.6" fill="#ffb0a0" stroke="none"/>'),
  lock: svg('<rect x="7" y="14" width="18" height="13" rx="3" fill="#f2c45c"/><path d="M11 14V10a5 5 0 0 1 10 0v4"/><path d="M16 19v3" stroke-width="2.6"/>'),
  roots: svg('<path d="M16 3V14"/><path d="M16 9q-5 -1 -6.5 -5.5q5 .5 6.5 5.5Z" fill="#9fdc8f" stroke-width="1.6"/><path d="M5 14H27" stroke-width="2"/><path d="M16 14v13M16 17c-3 2 -7 3 -9 8M16 17c3 2 7 3 9 8M16 21c-2 1 -3 3 -4 6M16 21c2 1 3 3 4 6" stroke="#b07a4a" stroke-width="1.8"/>'),
  purse: svg('<path d="M10 11C7 15 6 19 7 23C8 27.5 24 27.5 25 23C26 19 25 15 22 11Z" fill="#e0b07c"/><path d="M10 11h12M12 6.5l4 4.5l4 -4.5"/><path d="M16 15.5c-2.4 2 -2.4 5.2 0 7.4c2.4 -2.2 2.4 -5.4 0 -7.4Z" fill="#d9f0c0" stroke-width="1.4"/>'),
  thumb: svg('<path d="M5 27.5Q16 24 27 27.5" stroke-width="2"/><path d="M16 26V12"/><path d="M16 21q-7 -1 -9 -7q7 0 9 7Z" fill="#9fdc8f"/><path d="M16 16q7 -1 9 -7q-7 0 -9 7Z" fill="#9fdc8f"/><path d="M8 5l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#ffe27a" stroke-width="1.3"/>'),
  charm: svg('<path d="M16 3v5"/><path d="M8 18c0 -6 4 -9 8 -10c4 1 8 4 8 10c0 5 -4 9 -8 10c-4 -1 -8 -5 -8 -10Z" fill="#aed0d8"/><path d="M11 18.5c1.5 -2.5 3.5 -2.5 5 0s3.5 2.5 5 0" stroke-width="1.8"/><path d="M13 13.5l1 1M18 13l-1 1.5" stroke-width="1.6"/>'),
  press: svg('<rect x="5" y="17" width="22" height="10" rx="2" fill="#e8c38c"/><rect x="7" y="13" width="18" height="4" rx="1" fill="#f6ecd4"/><path d="M10 13V6M22 13V6M7 6h18" stroke-width="2"/><path d="M14 15c1 -2 3 -2 4 0" stroke="#e2875a" stroke-width="1.6"/><circle cx="16" cy="22" r="2" fill="#ffc2dc"/>'),
  heir: svg('<path d="M16 4l3.2 6.5 7 1-5.1 5 1.2 7-6.3-3.3-6.3 3.3 1.2-7-5.1-5 7-1Z" fill="#cdb8ff"/><path d="M11 24l-2 5 3-1 2 2 1-4M21 24l2 5-3-1-2 2-1-4" stroke-width="1.6" fill="#ffc2dc"/>'),
  petal: svg('<path d="M16 28C6 22 6 10 16 4C26 10 26 22 16 28Z" fill="#ffc2dc"/><path d="M16 24V10" stroke-width="1.6"/>'),
  flame: svg('<path d="M16 29c-7 0 -10 -5 -9 -10c1 -5 5 -7 5 -13c4 2 7 6 7 10c1 -2 2 -3 2 -5c3 3 5 6 4 10c-1 5 -4 8 -9 8Z" fill="#ffb27a"/><path d="M16 27c-3 0 -4 -2 -4 -4c0 -3 3 -4 3 -7c3 2 5 4 5 7c0 2 -2 4 -4 4Z" fill="#ffe27a"/>'),
  sun: svg(`<circle cx="16" cy="16" r="6.5" fill="#ffe27a"/>${ring(8, a => `<path d="M16 5.5V2.5" transform="rotate(${a} 16 16)"/>`)}`),
  cake: svg('<rect x="5" y="15" width="22" height="12" rx="3" fill="#ffc2dc"/><path d="M5 20q3.7 3 7.3 0t7.4 0t7.3 0" stroke-width="1.8"/><path d="M16 15V10" /><path d="M16 9c-2 -2 -1 -4 0 -6c1 2 2 4 0 6Z" fill="#ffe27a" stroke-width="1.6"/>'),
  drop: svg('<path d="M16 3C20 10 25 15 25 20A9 9 0 0 1 7 20C7 15 12 10 16 3Z" fill="#9fd4ff"/><path d="M11.5 20a4.5 4.5 0 0 0 3 4" stroke="#fff" stroke-width="2"/>'),
  heart: svg('<path d="M16 27C6 20 3 14 5 9.5C7 5 13 5 16 10C19 5 25 5 27 9.5C29 14 26 20 16 27Z" fill="#ffc2dc"/>'),
  heartFull: svg('<path d="M16 27C6 20 3 14 5 9.5C7 5 13 5 16 10C19 5 25 5 27 9.5C29 14 26 20 16 27Z" fill="#ff7fb0"/><path d="M9 11q1 -3 4 -3" stroke="#fff" stroke-width="2"/>'),
  pencil: svg('<path d="M6 26l1.5 -6L21 6.5l4.5 4.5L12 24.5Z" fill="#ffe27a"/><path d="M18.5 9l4.5 4.5M7.5 20l4.5 4.5"/>'),
  // a postcard with a little flower on it, and an arrow sending it off
  share: svg('<rect x="3" y="9" width="20" height="17" rx="3" fill="#fbf4e3"/><path d="M8 22v-5"/><circle cx="8" cy="15" r="2.6" fill="#ffc2dc" stroke-width="1.6"/><path d="M13 16h6M13 20h5" stroke-width="1.6"/><path d="M20 10C21 6 24 4.5 28 4.5" stroke-width="2"/><path d="M25 2l3.2 2.5L25 7.5" stroke-width="2"/>'),
  download: svg('<path d="M16 4v15"/><path d="M10 13.5l6 6 6-6"/><path d="M5 22v3.5a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V22" fill="#aed0d8"/>'),
  copy: svg('<rect x="10" y="10" width="16" height="17" rx="3" fill="#fbf4e3"/><path d="M6 21V7a2 2 0 0 1 2-2h12"/>'),
  can: svg('<path d="M10 5h12l-1 4H11Z" fill="#bdf2dc"/><path d="M6 10h20l-3 17H9Z" fill="#e8c38c"/><path d="M7 15.5h18M8 21h16" stroke-width="1.6"/><path d="M11 10c0 -6 10 -6 10 0" stroke-width="1.8"/>'),
  window: svg('<rect x="5" y="5" width="22" height="20" rx="2" fill="#c4e4ff"/><circle cx="21" cy="11" r="3.4" fill="#ffe27a"/><path d="M16 5v20M5 15h22"/><path d="M3 25h26v3H3Z" fill="#c98f55"/>'),
  song: svg('<path d="M12 23V7l13 -3v15"/><ellipse cx="9" cy="23.5" rx="4" ry="3.2" fill="#cdb8ff"/><ellipse cx="22" cy="19.5" rx="4" ry="3.2" fill="#cdb8ff"/><path d="M12 11l13 -3" stroke-width="3"/>'),
  dew: svg('<path d="M5 27C5 16 12 9 26 7C26 19 19 26 5 27Z" fill="#b4d29c"/><path d="M8 24C12 19 16 15 22 11" stroke-width="1.6"/><path d="M18 14C20 17.5 22 19 22 21A4 4 0 0 1 14 21C14 19 16 17.5 18 14Z" fill="#c4e4ff"/>'),
  chime: svg('<path d="M6 5h20"/><path d="M10 5v7M16 5v11M22 5v8" stroke-width="1.6"/><rect x="8.5" y="12" width="3" height="8" rx="1.5" fill="#cdb8ff"/><rect x="14.5" y="16" width="3" height="8" rx="1.5" fill="#ffe27a"/><rect x="20.5" y="13" width="3" height="8" rx="1.5" fill="#bdf2dc"/><path d="M16 24v3" stroke-width="1.6"/><path d="M13 27.5h6l-3 2Z" fill="#ffc2dc"/>'),
  clover: svg(`<path d="M16 17q2 6 6 11" stroke-width="2"/>${ring(4, a => `<path d="M16 16C12 13 9 9 12 6.5C14 5 16 6.5 16 8C16 6.5 18 5 20 6.5C23 9 20 13 16 16Z" transform="rotate(${a} 16 16)" fill="#9fdc8f"/>`)}<circle cx="16" cy="16" r="1.6" fill="#ffe27a" stroke="none"/>`),
  bird: svg('<path d="M5 18c3 -1 5 -4 7 -7c2 -3 6 -4 9 -2l3 -1l-1 3c1 5 -2 10 -8 11c-4 .6 -8 -1 -10 -4Z" fill="#aed0d8"/><path d="M12 17c3 1 6 0 8 -3" stroke-width="1.8"/><circle cx="20.5" cy="10.5" r="1" fill="currentColor"/><path d="M14 24l-1 4M17 24l1 4" stroke-width="1.8"/>'),
  leaf: svg('<path d="M6 26C5 15 12 6 27 5C27 18 19 26 6 26Z" fill="#b4d29c"/><path d="M6 26C11 19 16 14 22 10" stroke-width="1.8"/>'),
  speaker: svg('<path d="M5 12h5l7 -6v20l-7 -6H5Z" fill="#f4e8d0"/><path d="M21 11.5q3 4.5 0 9M24.5 8q6 8 0 16"/>'),
  speakerOff: svg('<path d="M5 12h5l7 -6v20l-7 -6H5Z" fill="#f4e8d0"/><path d="M21.5 12.5l7 7M28.5 12.5l-7 7"/>'),
  sparkle: svg('<path d="M16 3l2.6 10.4L29 16l-10.4 2.6L16 29l-2.6 -10.4L3 16l10.4 -2.6Z" fill="#cdb8ff"/>'),
  plus: svg('<path d="M16 7v18M7 16h18" stroke-width="3"/>'),
  left: svg('<path d="M19 7l-9 9 9 9" stroke-width="3.2"/>'),
  right: svg('<path d="M13 7l9 9-9 9" stroke-width="3.2"/>'),
  // weather traits
  dewy: svg('<path d="M14 4C18 11 23 15 23 20A9 9 0 0 1 5 20C5 15 10 11 14 4Z" fill="#d6eeff"/><circle cx="10.5" cy="20" r="2.4" fill="#fff" stroke="none"/><path d="M25 5l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1Z" fill="#a9d8ff" stroke-width="1.4"/>'),
  breezy: svg('<path d="M3 13h13a4 4 0 1 0 -4 -4M3 20h18a4 4 0 1 1 -4 4" fill="none"/><path d="M26 9c-3 -3 -6 0 -4 3c3 1 6 -1 4 -3Z" fill="#ffc2dc" stroke-width="1.6"/>'),
  pollinated: svg('<ellipse cx="11" cy="12" rx="5.5" ry="7" fill="#ffc2dc"/><ellipse cx="21" cy="12" rx="5.5" ry="7" fill="#cdb8ff"/><path d="M16 9v15M16 9l-3 -5M16 9l3 -5"/><circle cx="6" cy="25" r="2.2" fill="#ffd84a" stroke-width="1.3"/><circle cx="26" cy="25" r="2.2" fill="#ffd84a" stroke-width="1.3"/><circle cx="16" cy="28" r="1.8" fill="#ffd84a" stroke-width="1.2"/>'),
  starlit: svg('<circle cx="16" cy="16" r="11" fill="#fff3b0" stroke="none" opacity=".8"/><path d="M16 4l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z" fill="#ffd84a"/>'),
  moonlit: svg('<circle cx="16" cy="16" r="12" fill="#e3e8ff" stroke="none" opacity=".7"/><path d="M19 4a12 12 0 1 0 9 17a9.5 9.5 0 1 1 -9 -17Z" fill="#f6f2dc"/>'),
  honeyed: svg('<path d="M16 3l10 6v12l-10 6l-10 -6V9Z" fill="#ffd27a"/><path d="M12 15c0 -3 4 -3 4 0v6a2 2 0 0 1 -4 0Z" fill="#f2a93b" stroke-width="1.6"/><path d="M20 12c0 -2 3 -2 3 0v4a1.5 1.5 0 0 1 -3 0Z" fill="#f2a93b" stroke-width="1.4"/>'),
  // fusions
  frosted: svg(`${ring(3, a => `<path d="M16 3V29M12 6l4 4 4 -4M12 26l4 -4 4 4" transform="rotate(${a} 16 16)" stroke="#7fb6d8"/>`)}<circle cx="16" cy="16" r="3.4" fill="#eaf6ff"/>`),
  blossoming: svg(`<g transform="translate(13 17)">${ring(5, a => `<circle cy="-6" r="4.6" transform="rotate(${a})" fill="#ffc2dc"/>`)}<circle r="3.4" fill="#ffd84a"/></g><g transform="translate(25 7)" stroke-width="1.5">${ring(5, a => `<circle cy="-2.8" r="2.2" transform="rotate(${a})" fill="#cdb8ff"/>`)}</g>`),
  celestial: svg('<ellipse cx="16" cy="17" rx="14" ry="5" transform="rotate(-14 16 17)" stroke="#cdb8ff" stroke-width="2"/><circle cx="16" cy="16" r="7" fill="#ffe27a"/><path d="M27 4l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#fff3b0" stroke-width="1.3"/>'),
  gilded: svg(`<g transform="translate(16 16)">${ring(6, a => `<ellipse cy="-7.5" rx="4.6" ry="7" transform="rotate(${a})" fill="#ffe7a0" stroke="#c9902a"/>`)}<circle r="4" fill="#e8b33c"/></g>`),
  // rare
  golden: svg(`<circle cx="16" cy="16" r="13" fill="#ffe7a0" stroke="none" opacity=".6"/><g transform="translate(16 16)">${ring(5, a => `<circle cy="-6.5" r="5" transform="rotate(${a})" fill="#f2c045"/>`)}<circle r="4" fill="#d48f1d"/></g><path d="M27 2l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#fff3b0" stroke-width="1.3"/>`),
  twilight: svg(`<circle cx="16" cy="16" r="13" fill="#d9c6f2" stroke="none" opacity=".6"/><g transform="translate(16 17)">${ring(5, a => `<circle cy="-6.5" r="5" transform="rotate(${a})" fill="#9b84d4"/>`)}<circle r="4" fill="#f2b98a"/></g><path d="M5 6a4 4 0 1 0 5 5a3 3 0 1 1 -5 -5Z" fill="#fff3d6" stroke-width="1.3"/>`),
  prismatic: svg('<path d="M3 24a13 13 0 0 1 26 0" stroke="#ffb3c7" stroke-width="3.4"/><path d="M7 24a9 9 0 0 1 18 0" stroke="#ffe27a" stroke-width="3.4"/><path d="M11 24a5 5 0 0 1 10 0" stroke="#a9d8ff" stroke-width="3.4"/><path d="M1.5 24a14.5 14.5 0 0 1 29 0M12.5 24a3.5 3.5 0 0 1 7 0" stroke-width="1.4"/><path d="M26 3l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1Z" fill="#cdb8ff" stroke-width="1.3"/>'),
  // garden events
  rain: svg('<path d="M8 18c-4 0 -5 -6 -1 -7c0 -5 7 -7 9 -3c3 -3 9 -1 8 4c4 1 3 6 -1 6Z" fill="#c4e4ff"/><path d="M10 22l-1.5 4M16 22l-1.5 4M22 22l-1.5 4" stroke="#5fb2f0" stroke-width="2.4"/>'),
  wind: svg('<path d="M3 12h14a4 4 0 1 0 -4 -4M3 18h20a4 4 0 1 1 -4 4" fill="none"/><path d="M24 6c-4 -1 -5 3 -2 5c3 -1 4 -4 2 -5Z" fill="#ffc2dc" stroke-width="1.6"/><path d="M27 15c-3 0 -3 3 -1 4c2 -1 3 -3 1 -4Z" fill="#ffc2dc" stroke-width="1.4"/>'),
  flutter: svg('<ellipse cx="10" cy="12" rx="6" ry="7.5" fill="#ffc2dc"/><ellipse cx="22" cy="12" rx="6" ry="7.5" fill="#cdb8ff"/><ellipse cx="11.5" cy="21.5" rx="4" ry="4.5" fill="#cdb8ff"/><ellipse cx="20.5" cy="21.5" rx="4" ry="4.5" fill="#ffc2dc"/><path d="M16 9v17M16 9l-3 -5M16 9l3 -5"/>'),
  stars: svg('<path d="M4 26L17 13" stroke="#cdb8ff" stroke-width="3"/><path d="M21 3l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2Z" fill="#ffe27a"/>'),
  moon: svg('<path d="M18 3a13 13 0 1 0 11 18a10.5 10.5 0 1 1 -11 -18Z" fill="#f6f2dc"/><path d="M8 25c0 1.6 1 2.6 2 2.6s2 -1 2 -2.6c0 -1.4 -2 -4 -2 -4s-2 2.6 -2 4Z" fill="#c4e4ff" stroke-width="1.5"/>'),
  bees: svg('<ellipse cx="11" cy="10" rx="5" ry="6.5" fill="#eaf6ff" transform="rotate(-20 11 10)"/><ellipse cx="19" cy="9" rx="5" ry="6.5" fill="#eaf6ff" transform="rotate(20 19 9)"/><ellipse cx="15" cy="19" rx="9.5" ry="7" fill="#ffd84a"/><path d="M12 12.6v12.8M18 12.6v12.8" stroke-width="2.6"/><circle cx="26.5" cy="17" r="1.2" fill="currentColor"/>'),
  snow: svg(`${ring(3, a => `<path d="M16 4V28M12.5 7l3.5 3.5 3.5 -3.5M12.5 25l3.5 -3.5 3.5 3.5" transform="rotate(${a} 16 16)" stroke="#8fc3e6"/>`)}<circle cx="16" cy="16" r="3" fill="#f4fbff"/>`),
  rainbow: svg('<path d="M3 25a13 13 0 0 1 26 0" stroke="#efb0a8" stroke-width="3.2"/><path d="M7 25a9 9 0 0 1 18 0" stroke="#f2d07a" stroke-width="3.2"/><path d="M11 25a5 5 0 0 1 10 0" stroke="#a9cfdc" stroke-width="3.2"/><path d="M2 27c2 -3 6 -3 7 0Z M23 27c1 -3 5 -3 7 0Z" fill="#f4fbff" stroke-width="1.6"/>'),
  aurora: svg('<path d="M3 20C8 10 12 22 17 12S26 8 29 14" stroke="#8fe0b8" stroke-width="3.4"/><path d="M3 26C8 18 12 28 17 20S26 16 29 21" stroke="#c3a6f0" stroke-width="3"/><path d="M24 3l.9 2.2 2.2.9-2.2.9-.9 2.2-.9-2.2-2.2-.9 2.2-.9Z" fill="#fff3b0" stroke-width="1.2"/>'),
  // rarer skies' traits
  snowy: svg('<path d="M5 22c0 -9 5 -14 11 -14s11 5 11 14Z" fill="#cfe2f0"/><path d="M4 22c2 -4 6 -5 8 -3c2 -3 6 -3 8 0c2 -2 6 -1 8 3Z" fill="#fbfdff"/><circle cx="16" cy="25.5" r="2" fill="#ffc2dc" stroke-width="1.4"/><path d="M26 4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" fill="#e3f2ff" stroke-width="1.2"/>'),
  iridescent: svg(`<g transform="translate(16 16)">${ring(5, (a, i) => `<ellipse cy="-7" rx="4.6" ry="7" transform="rotate(${a})" fill="${['#efb0a8', '#f2d07a', '#b8d6a2', '#a9cfdc', '#c3b2e0'][Math.round(a / 72)]}"/>`)}<circle r="3.6" fill="#fff6e2"/></g>`),
  auroral: svg('<circle cx="16" cy="18" r="6" fill="#ffe27a"/><path d="M3 12C7 4 11 14 16 7S25 3 29 9" stroke="#8fe0b8" stroke-width="3"/><path d="M4 28c4 -4 8 1 12 -2s8 -4 12 0" stroke="#c3a6f0" stroke-width="2.4"/>'),
  crystalline: svg('<path d="M16 3l7 9 -7 17 -7 -17Z" fill="#dff1fb"/><path d="M9 12h14M16 3v26M12 12l4 17 4 -17" stroke-width="1.4"/><path d="M27 18l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#fff" stroke-width="1.2"/>'),
  cosy: svg('<path d="M5 13c4 3 18 3 22 0v5c-4 3 -18 3 -22 0Z" fill="#e98a8a"/><path d="M19 17l2 11h-5l-1 -10" fill="#e98a8a"/><path d="M9 14.5v4M13 15.5v4M23 14.5v4M17 26h4" stroke="#fbf3e4" stroke-width="1.6"/><path d="M12 9c0 -3 2 -3 2 -6M18 9c0 -3 2 -3 2 -6" stroke="#ffb27a" stroke-width="1.6"/>'),
  radiant: svg('<circle cx="16" cy="16" r="13" fill="none" stroke="#c3a6f0" stroke-width="2.4"/><circle cx="16" cy="16" r="9.5" fill="none" stroke="#8fe0b8" stroke-width="2.4"/><circle cx="16" cy="16" r="6" fill="#ffe27a"/><path d="M16 2v4M16 26v4M2 16h4M26 16h4" stroke-width="1.6"/>'),
  frostbloom: svg(`<circle cx="16" cy="16" r="13" fill="#d6ecf8" stroke="none" opacity=".7"/><g transform="translate(16 16)">${ring(5, a => `<path d="M0 -12L3.5 -6L0 -3L-3.5 -6Z" transform="rotate(${a})" fill="#a9d4ee"/>`)}<circle r="3.4" fill="#f4fbff"/></g>`)
};

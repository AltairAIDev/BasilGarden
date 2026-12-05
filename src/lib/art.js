// Painted flower drawings, returned as SVG strings: no black outlines, just a faint warm edge, a shadow layer under
// each petal and a dab of light on top. Every colour goes through c() so a thirsty flower greys out. All artwork is
// original to Basil Garden.
import { KINDS, STAGE, growthAt, stageOf, extrasOf, hydrated, TRAITS, prismatic } from './game.js';

export const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const EDGE = 'rgba(52,38,22,.34)';
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n)).join('');
const fill = (col, extra = '') => `style="fill:${col}${extra}"`;
// a leaf: a shaded underside, a lit upper half and a pale vein
const leaf = (x, y, a, len, c) =>
  `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0Q${len * .5} ${-len * .38} ${len} 0Q${len * .5} ${len * .38} 0 0Z" ${fill(c('#527f45'))}/>`
  + `<path d="M1 -.5Q${len * .5} ${-len * .34} ${len * .96} -.5Q${len * .5} ${-len * .08} 1 -.5Z" stroke="none" ${fill(c('#8dbb68'))}/>`
  + `<path d="M3 0L${len * .78} 0" stroke-width="1.1" style="stroke:${c('#c4dd9a')};opacity:.75"/></g>`;

const tulipHead = (c, back, front, shade, light) => `<path d="M-8 -2C-11 -20 -5 -36 0 -44C5 -36 11 -20 8 -2Z" ${fill(c(back))}/>`
    + `<path d="M-19 -8C-21 -26 -13 -37 -9 -41C-5 -31 -1 -29 0 -29C1 -29 5 -31 9 -41C13 -37 21 -26 19 -8C15 6 -15 6 -19 -8Z" ${fill(c(front))}/>`
    + `<path d="M6 -6C14 -10 16 -24 11 -35C17 -24 19 -12 14 -4C12 0 8 1 6 -6Z" stroke="none" ${fill(c(shade), ';opacity:.6')}/>`
    + `<path d="M-14 -10C-16 -22 -12 -31 -9 -36C-8 -28 -9 -18 -11 -9Z" stroke="none" ${fill(c(light), ';opacity:.8')}/>`;

const HEAD = {
  sunflower: c => ring(14, a => `<ellipse cy="-26" rx="7" ry="13.5" transform="rotate(${a + 12})" ${fill(c('#c97b1d'))}/>`)
    + ring(14, a => `<ellipse cy="-25" rx="6.5" ry="13" transform="rotate(${a})" ${fill(c('#f0b02e'))}/>`)
    + ring(14, a => `<ellipse cy="-29" rx="3" ry="7" stroke="none" transform="rotate(${a - 3})" ${fill(c('#fad77a'), ';opacity:.85')}/>`)
    + `<circle r="17" ${fill(c('#5e3a1c'))}/><circle cx="-3" cy="-3" r="12" stroke="none" ${fill(c('#83532a'))}/>`
    + [[-6, -5], [3, -8], [8, 1], [-2, 4], [-9, 4], [4, 9], [0, -1], [10, -6], [-5, 11]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" stroke="none" ${fill(c('#2f1c0c'))}/>`).join('')
    + `<ellipse cx="-6" cy="-8" rx="5" ry="3" stroke="none" ${fill('rgba(255,214,150,.35)')}/>`,
  daisy: c => ring(16, a => `<ellipse cy="-20" rx="5" ry="12" transform="rotate(${a + 11})" ${fill(c('#c8c6d8'))}/>`)
    + ring(16, a => `<ellipse cy="-20" rx="4.6" ry="12" transform="rotate(${a})" ${fill(c('#f7f1e3'))}/>`)
    + ring(16, a => `<ellipse cy="-23" rx="1.8" ry="6" stroke="none" transform="rotate(${a - 4})" ${fill('rgba(255,255,255,.9)')}/>`)
    + `<circle r="9" ${fill(c('#e7a32e'))}/><circle cx="-2" cy="-2" r="5.5" stroke="none" ${fill(c('#f6cd5a'))}/>`,
  tulip: c => tulipHead(c, '#c94a64', '#ea7a91', '#c4566d', '#f9bcc6'),
  // the same cup in white: a cool grey shade inside and a warm cream light
  whitetulip: c => tulipHead(c, '#cfcbc0', '#f7f4ec', '#bfc3cc', '#ffffff'),
  gardenia: c => ring(6, a => `<ellipse cy="-15" rx="11.5" ry="15.5" transform="rotate(${a + 8})" ${fill(c('#cfc2a3'))}/>`)
    + ring(6, a => `<ellipse cy="-15" rx="11" ry="15" transform="rotate(${a})" ${fill(c('#f3ead4'))}/>`)
    + ring(6, a => `<ellipse cy="-19" rx="4" ry="7" stroke="none" transform="rotate(${a - 6})" ${fill('rgba(255,253,245,.85)')}/>`)
    + ring(5, a => `<ellipse cy="-7" rx="7" ry="10" transform="rotate(${a + 36})" ${fill(c('#f8eccb'))}/>`)
    + `<circle r="4" ${fill(c('#d9a948'))}/>`,
  lily: c => ring(6, a => `<g transform="rotate(${a})"><path d="M0 0C9 -10 7 -27 0 -37C-7 -27 -9 -10 0 0Z" ${fill(c('#b393de'))}/>`
    + `<path d="M0 -2C-6 -11 -5 -25 0 -34C-2 -24 -2 -12 0 -2Z" stroke="none" ${fill(c('#e2d4f6'), ';opacity:.85')}/>`
    + `<path d="M0 -6L0 -27" stroke-width="1.2" style="stroke:${c('#8463bd')};opacity:.7"/></g>`)
    + [[-9, -15], [0, -18], [9, -15]].map(([x, y]) => `<path d="M0 0L${x} ${y}" stroke-width="1.2" style="stroke:${c('#7a9a52')}"/><circle cx="${x}" cy="${y}" r="2.6" stroke="none" ${fill(c('#e3823f'))}/>`).join(''),
  forget: c => [[0, -4], [-15, 3], [15, 3], [-8, -19], [9, -18]].map(([x, y]) =>
    `<g transform="translate(${x} ${y})">${ring(5, a => `<circle cy="-5.2" r="4.6" transform="rotate(${a})" ${fill(c('#6f98d4'))}/>`)}`
    + `${ring(5, a => `<circle cx="-.8" cy="-6.2" r="1.9" stroke="none" transform="rotate(${a})" ${fill(c('#b8d0f2'), ';opacity:.9')}/>`)}<circle r="2.4" ${fill(c('#f0cd5e'))}/></g>`).join(''),
  // an arching sprig of little white bells over one broad leaf
  lilyvalley: c => `<g transform="translate(-15 12)"><path d="M-4 6C-14 -14 -8 -34 4 -42C-2 -26 -2 -10 4 6Z" ${fill(c('#527f45'))}/>`
    + `<path d="M-2 4C-8 -12 -5 -28 2 -37C-1 -24 -1 -10 -2 4Z" stroke="none" ${fill(c('#8dbb68'), ';opacity:.8')}/>`
    + `<path d="M2 6C-2 -22 12 -40 32 -34" stroke-width="2.4" style="stroke:${c('#5f8a4c')}"/>`
    + [[1, -8, 4.2], [2, -20, 5], [8, -30, 5.4], [17, -35, 5.6], [25, -35, 5], [32, -30, 4.2]].map(([x, y, r]) =>
      `<path d="M${x} ${y}v${r * .9}" stroke-width="1.2" style="stroke:${c('#5f8a4c')}"/>`
      + `<g transform="translate(${x} ${y + r * 1.9})"><path d="M${-r} 0C${-r} ${-r * 1.4} ${r} ${-r * 1.4} ${r} 0L${r * 1.15} ${r * .55}L${r * .45} ${r * .3}L0 ${r * .65}L${-r * .45} ${r * .3}L${-r * 1.15} ${r * .55}Z" ${fill(c('#fbfaf3'))}/>`
      + `<path d="M${r * .2} ${-r * .9}C${r * .8} ${-r * .6} ${r} ${-r * .2} ${r} ${r * .2}L${r * .5} ${r * .2}Z" stroke="none" ${fill(c('#d4d8cf'), ';opacity:.8')}/></g>`).join('')
    + `</g>`,
  // a tall spike of ruffled blossoms, opening from the bottom up
  gladiolus: c => `<path d="M0 22V-52" stroke-width="2.6" style="stroke:${c('#5f8a4c')}"/>`
    + Array.from({ length: 5 }, (_, i) => {
      const y = 12 - i * 13, x = i % 2 ? 6 : -6, r = 11 - i * 1.4;
      return `<g transform="translate(${x} ${y})">`
        + ring(5, a => `<circle cy="${-r * .55}" r="${r * .62}" transform="rotate(${a + 18})" ${fill(c('#c9574a'))}/>`)
        + ring(5, a => `<circle cy="${-r * .5}" r="${r * .58}" transform="rotate(${a})" ${fill(c('#ee7f6b'))}/>`)
        + `<circle r="${r * .4}" stroke="none" ${fill(c('#fbd2b8'))}/><circle cx="${-r * .4}" cy="${-r * .55}" r="${r * .2}" stroke="none" ${fill('rgba(255,240,228,.7)')}/></g>`;
    }).join('')
    + `<ellipse cx="-3" cy="-56" rx="2.8" ry="5" transform="rotate(-12 -3 -56)" ${fill(c('#8dbb68'))}/><ellipse cx="2" cy="-62" rx="2.2" ry="4" transform="rotate(10 2 -62)" ${fill(c('#a7c97f'))}/>`,
  // the pink flower on top of the cactus (the cactus body itself is drawn by cactusBody)
  cactus: c => ring(10, a => `<path d="M0 0C4 -6 4 -16 0 -22C-4 -16 -4 -6 0 0Z" transform="rotate(${a + 18})" ${fill(c('#d9617f'))}/>`)
    + ring(10, a => `<path d="M0 0C4 -6 4 -15 0 -20C-4 -15 -4 -6 0 0Z" transform="rotate(${a})" ${fill(c('#f08aa8'))}/>`)
    + ring(10, a => `<path d="M0 -6L0 -15" stroke-width="1.6" transform="rotate(${a})" style="stroke:${c('#fbc6d4')};opacity:.85"/>`)
    + `<circle r="5" ${fill(c('#f2c045'))}/><circle cx="-1.5" cy="-1.5" r="2.2" stroke="none" ${fill(c('#fbe08a'))}/>`,
  // Unlocked with seeds:
  rose: c => ring(5, a => `<ellipse cy="-15" rx="14" ry="13" transform="rotate(${a + 14})" ${fill(c('#962437'))}/>`)
    + ring(5, a => `<ellipse cy="-14" rx="13.5" ry="12.5" transform="rotate(${a})" ${fill(c('#c8384f'))}/>`)
    + ring(5, a => `<ellipse cy="-18" rx="5" ry="3.6" stroke="none" transform="rotate(${a - 8})" ${fill(c('#e97b8c'), ';opacity:.7')}/>`)
    + ring(4, a => `<ellipse cy="-6" rx="9.5" ry="9" transform="rotate(${a + 45})" ${fill(c('#d64a60'))}/>`)
    + `<circle r="8.5" ${fill(c('#a92b41'))}/>`
    + `<path d="M-1 -1.5C2 -4 6 -1 4.5 2.5C3 6 -3.5 6 -5 2C-6.5 -2.5 -2 -7 3 -6.5" stroke-width="1.6" style="stroke:${c('#6f1626')}"/>`
    + `<ellipse cx="-9" cy="-14" rx="5" ry="2.8" transform="rotate(-30 -9 -14)" stroke="none" ${fill('rgba(255,220,226,.35)')}/>`,
  lavender: c => `<path d="M0 6V-48" stroke-width="2.4" style="stroke:${c('#5f8a4c')}"/>`
    + Array.from({ length: 8 }, (_, i) => {
      const y = 2 - i * 6.2, r = 5.4 - i * .4, dx = 4.6 - i * .3;
      return [-dx, dx].map(x => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .82}" transform="rotate(${x < 0 ? -25 : 25} ${x} ${y})" ${fill(c(i % 2 ? '#8a6cc4' : '#7a5db6'))}/>`).join('')
        + `<ellipse cy="${y - 2.4}" rx="${r * .85}" ry="${r * .75}" ${fill(c('#a68bde'))}/>`
        + `<circle cx="${-r * .3}" cy="${y - 3.4}" r="${r * .32}" stroke="none" ${fill(c('#dccdf7'), ';opacity:.85')}/>`;
    }).join('')
    + `<ellipse cy="-49" rx="2.6" ry="4" ${fill(c('#a68bde'))}/>`,
  moonflower: c => `<circle r="36" stroke="none" ${fill('rgba(205,215,255,.22)')}/>`
    + ring(5, a => `<ellipse cy="-15" rx="15.5" ry="17" transform="rotate(${a + 6})" ${fill(c('#c6c8e6'))}/>`)
    + ring(5, a => `<ellipse cy="-15" rx="15" ry="16.5" transform="rotate(${a})" ${fill(c('#f6f5ff'))}/>`)
    + ring(5, a => `<path d="M0 -4L0 -29" stroke-width="2.2" transform="rotate(${a + 36})" style="stroke:${c('#e2e5fb')}"/>`)
    + ring(5, a => `<path d="M0 -6L0 -27" stroke-width="1.1" transform="rotate(${a + 36})" style="stroke:${c('#b9bde0')};opacity:.8"/>`)
    + `<circle r="8" ${fill(c('#e9f2d6'))}/><circle r="3.4" stroke="none" ${fill(c('#c9dc8f'))}/>`,
  // four broad, crinkled petals around a dark heart and a ring of black stamens
  poppy: c => ring(4, a => `<path d="M0 0C-17 -4 -21 -23 -10 -31C-4 -35 4 -35 10 -31C21 -23 17 -4 0 0Z" transform="rotate(${a + 45})" ${fill(c('#b8321f'))}/>`)
    + ring(4, a => `<path d="M0 0C-16 -4 -19 -22 -9 -29C-3 -33 3 -33 9 -29C19 -22 16 -4 0 0Z" transform="rotate(${a})" ${fill(c('#e8553a'))}/>`)
    + ring(4, a => `<path d="M-5 -12C-9 -18 -7 -25 -2 -27M4 -11C7 -16 7 -22 4 -26" stroke-width="1.4" transform="rotate(${a - 8})" style="stroke:${c('#f79a7c')};opacity:.75"/>`)
    + ring(4, a => `<ellipse cy="-7" rx="5" ry="6" stroke="none" transform="rotate(${a})" ${fill(c('#2a1616'), ';opacity:.5')}/>`)
    + ring(14, a => `<g transform="rotate(${a})"><path d="M0 -5L0 -10" stroke-width="1.1" style="stroke:${c('#2a1a22')}"/><circle cy="-10.6" r="1.2" stroke="none" ${fill(c('#2a1a22'))}/></g>`)
    + `<circle r="5" ${fill(c('#5c6b3a'))}/>` + ring(6, a => `<path d="M0 0L0 -4.4" stroke-width=".9" transform="rotate(${a})" style="stroke:${c('#c9d38a')}"/>`),
  // a camellia: two rounds of soft overlapping petals and a golden boss of stamens
  camellia: c => ring(7, a => `<ellipse cy="-17" rx="11" ry="13" transform="rotate(${a + 10})" ${fill(c('#c4607a'))}/>`)
    + ring(7, a => `<ellipse cy="-16" rx="10.5" ry="12.5" transform="rotate(${a})" ${fill(c('#e98fa6'))}/>`)
    + ring(7, a => `<ellipse cy="-21" rx="4" ry="5" stroke="none" transform="rotate(${a - 6})" ${fill(c('#f8c7d3'), ';opacity:.75')}/>`)
    + ring(5, a => `<ellipse cy="-9" rx="8" ry="9" transform="rotate(${a + 25})" ${fill(c('#f1a6b8'))}/>`)
    + ring(5, a => `<ellipse cy="-11" rx="3" ry="4" stroke="none" transform="rotate(${a + 19})" ${fill(c('#fde0e7'), ';opacity:.7')}/>`)
    + `<circle r="5.5" ${fill(c('#f2c045'))}/>` + ring(8, a => `<circle cy="-3.6" r="1.1" stroke="none" transform="rotate(${a})" ${fill(c('#fbe08a'))}/>`)
};
const bud = (col, c) => `<path d="M0 4C-11 -4 -10 -21 0 -31C10 -21 11 -4 0 4Z" ${fill(c(col))}/>`
  + `<path d="M2 2C9 -6 8 -18 1 -28C6 -18 6 -6 2 2Z" stroke="none" ${fill('rgba(60,25,20,.22)')}/>`
  + `<path d="M-3 -2C-7 -9 -6 -18 -2 -24C-4 -16 -4 -8 -3 -2Z" stroke="none" ${fill('rgba(255,250,240,.45)')}/>`
  + leaf(0, 2, -140, 13, c) + leaf(0, 2, -40, 13, c);
const SIDE = [[56, 132], [146, 126], [44, 166], [158, 160]];

// A cactus grows as one ribbed green body (with arms as it gets older) instead of a stem with leaves.
// Its flower sits on top at (100, top); extra blossoms sit on the arms. Returns the svg and the top.
const CACTUS_W = [0, 7, 11, 15, 18, 20], CACTUS_TOP = [0, 172, 150, 126, 112, 104];
function cactusBody(s, ex, c, spark) {
  const w = CACTUS_W[s], top = CACTUS_TOP[s], base = 192;
  const lobe = (x, y0, y1, hw) => `<path d="M${x - hw} ${y0}V${y1 + hw}A${hw} ${hw} 0 0 1 ${x + hw} ${y1 + hw}V${y0}Z" ${fill(c('#4f8a4a'))}/>`
    + `<path d="M${x - hw * .55} ${y0 - 2}V${y1 + hw}A${hw * .55} ${hw * .7} 0 0 1 ${x + hw * .1} ${y1 + hw * .4}V${y0 - 2}Z" stroke="none" ${fill(c('#7fb766'), ';opacity:.75')}/>`
    + `<path d="M${x} ${y0 - 3}V${y1 + hw * .6}" stroke-width="1" style="stroke:${c('#3d6e3a')};opacity:.6"/>`;
  const spines = (x, y0, y1, hw) => { let o = ''; for (let y = y1 + hw; y < y0 - 4; y += 9) for (const sx of [-hw * .6, hw * .6]) o += `<path d="M${x + sx} ${y}l${sx > 0 ? 3 : -3} -2M${x + sx} ${y}l${sx > 0 ? 3 : -3} 2" stroke-width=".9" style="stroke:${c('#f3ead0')}"/>`; return o; };
  let o = '';
  const arms = [];
  if (s >= 3) arms.push([-1, base - 30, top + 22]);
  if (s >= 4) arms.push([1, base - 44, top + 12]);
  for (const [d, y0, y1] of arms) {
    const ax = 100 + d * (w + 12), aw = w * .45;
    o += `<path d="M${100 + d * w * .5} ${y0}H${ax}" stroke-width="${aw * 1.6}" style="stroke:${c('#4f8a4a')}"/>` + lobe(ax, y0 + aw * .7, y1, aw) + spines(ax, y0, y1, aw);
  }
  o += lobe(100, base, top, w) + spines(100, base, top, w);
  const spots = arms.map(([d, , y1]) => [100 + d * (w + 12), y1 + 2]).concat([[100 - w * .7, top + w * 1.8], [100 + w * .7, top + w * 2.6]]);
  for (let i = 0; i < Math.min(ex, spots.length); i++) o += `<g transform="translate(${spots[i][0]} ${spots[i][1]}) scale(.45)">${HEAD.cactus(c)}</g>`;
  if (spark) o += SPARK.map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 -7L1.8 -1.8L7 0L1.8 1.8L0 7L-1.8 1.8L-7 0L-1.8 -1.8Z" stroke="none" style="fill:#fff1c0"/>`).join('');
  return o;
}
const SPARK = [[38, 64], [164, 54], [158, 98]];
const stemPath = (d, c) => `<path d="${d}" stroke-width="5.4" style="stroke:${c('#46723d')}"/><path d="${d}" stroke-width="2.2" style="stroke:${c('#89b866')}"/>`;
const GROUND = `<ellipse cx="100" cy="199" rx="50" ry="9" stroke="none" ${fill('rgba(20,12,4,.28)')}/><ellipse cx="100" cy="194" rx="40" ry="7" ${fill('#4e321e')}/>`;
const svgWrap = (vb, label, inner) => `<svg viewBox="${vb}" role="img" aria-label="${label}"><g fill="none" stroke="${EDGE}" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${inner}</g></svg>`;

export const emptyPlot = () => svgWrap('0 36 200 172', 'An empty spot of soil', GROUND
  + `<path d="M92 186q8 -6 16 0" stroke-width="2" stroke-dasharray="3 4" style="stroke:#f4e8d0"/>`
  + `<path d="M100 170v-14M93 163h14" stroke-width="3" style="stroke:#f4e8d0"/>`);

/** An empty pot waiting on the shelf for a friend. */
export const emptyPot = () => svgWrap('0 0 200 260', 'An empty pot', `<ellipse cx="100" cy="254" rx="66" ry="6" stroke="none" ${fill('rgba(20,12,4,.2)')}/>`
  + `<g stroke-dasharray="7 7" stroke-width="2" style="stroke:rgba(120,90,50,.55)"><path d="M48 204L60 252H140L152 204Z" ${fill('rgba(255,248,232,.28)')}/>`
  + `<rect x="40" y="190" width="120" height="16" rx="5" ${fill('rgba(255,248,232,.4)')}/></g>`
  + `<path d="M100 120v40M80 140h40" stroke-width="5" style="stroke:rgba(120,90,50,.5)"/>`);

/** The watering can, spout pointing left: weathered sage enamel with a clay-coloured band.
    viewBox 0 0 160 124; its body centre is (96, 80). */
export const wateringCan = (body = '#a7c2bd', band = '#d9957a') => `<svg viewBox="0 0 160 124" aria-hidden="true" focusable="false"><g stroke="rgba(38,52,50,.45)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">`
  + `<path d="M70 46C68 10 130 8 128 50" fill="none" stroke="#6f8f8a" stroke-width="9"/><path d="M70 46C68 10 130 8 128 50" fill="none" stroke="#bcd3cf" stroke-width="3" stroke-opacity=".8"/>`
  + `<path d="M58 94L18 50" stroke="#6f8f8a" stroke-width="13"/><path d="M58 94L18 50" stroke="${body}" stroke-width="8"/><path d="M56 89L20 49" stroke="#d6e6e2" stroke-width="2" stroke-opacity=".7"/>`
  + `<g transform="translate(18 50) rotate(48)"><path d="M3 -5L-12 -12V12L3 5Z" fill="${body}"/><ellipse cx="-12" rx="4" ry="12" fill="#dfeae6"/>`
  + `<g fill="#3e4f4c" stroke="none"><circle cx="-12" cy="-6" r="1.3"/><circle cx="-12" r="1.3"/><circle cx="-12" cy="6" r="1.3"/></g></g>`
  + `<path d="M52 46H136L129 114H59Z" fill="${body}"/><path d="M53.7 64H134.2L132.6 80H55.4Z" fill="${band}"/>`
  + `<path d="M112 46H136L129 114H106Z" stroke="none" fill="rgba(30,45,45,.2)"/>`
  + `<ellipse cx="94" cy="46" rx="42" ry="7.5" fill="#d3e3df"/><ellipse cx="94" cy="46" rx="32" ry="4" fill="#5f93b3" stroke-width="1.4"/>`
  + `<path d="M66 88L69 106" stroke="#f4fbf8" stroke-width="4.5" opacity=".6"/><path d="M78 72h4M90 72h4M102 72h4M114 72h4" stroke="rgba(90,40,20,.45)" stroke-width="2"/>`
  + `</g></svg>`;

// ---- weather traits (see TRAITS in game.js), drawn around the flower's head at (x, y) ----
const star4 = (x, y, r, fill) => `<path transform="translate(${x} ${y})" d="M0 ${-r}L${r * .26} ${-r * .26}L${r} 0L${r * .26} ${r * .26}L0 ${r}L${-r * .26} ${r * .26}L${-r} 0L${-r * .26} ${-r * .26}Z" stroke="none" style="fill:${fill}"/><circle cx="${x}" cy="${y}" r="${r * .9}" stroke="none" style="fill:${fill};opacity:.25"/>`;
const bead = (x, y, r) => `<g transform="translate(${x} ${y})"><path d="M0 ${-r * 1.5}C${r * .7} ${-r * .5} ${r} 0 ${r} ${r * .3}A${r} ${r} 0 0 1 ${-r} ${r * .3}C${-r} 0 ${-r * .7} ${-r * .5} 0 ${-r * 1.5}Z" stroke-width="1" style="fill:#cfe6f2;stroke:rgba(70,120,150,.4)"/><circle cx="${-r * .35}" cy="${r * .1}" r="${r * .3}" stroke="none" style="fill:#fff"/></g>`;
const RAINBOW = ['#efb0a8', '#f2d07a', '#b8d6a2', '#a9cfdc', '#c3b2e0'];

const crescent = (x, y, r) => `<path transform="translate(${x} ${y}) rotate(-20)" d="M0 ${-r}A${r} ${r} 0 1 0 0 ${r}A${r * .78} ${r * .78} 0 1 1 0 ${-r}Z" stroke="none" style="fill:#eef0fa"/><circle cx="${x}" cy="${y}" r="${r * 1.35}" stroke="none" style="fill:#dfe6ff;opacity:.28"/>`;
const flake = (x, y, r) => `<g transform="translate(${x} ${y})" stroke-width="1.6" style="stroke:#f4fbff">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0 ${-r}V${r}M-2 ${-r + 2}l2 2 2 -2M-2 ${r - 2}l2 -2 2 2"/>`).join('')}</g>`;
const blossom = (x, y, r, col) => `<g transform="translate(${x} ${y})" stroke="none">${ring(5, a => `<circle cy="${-r}" r="${r * .8}" transform="rotate(${a})" style="fill:${col}"/>`)}<circle r="${r * .6}" style="fill:#f6cd5a"/></g>`;
const honey = (x, y, r) => `<path transform="translate(${x} ${y})" d="M0 ${-r * 1.6}C${r * .8} ${-r * .4} ${r} 0 ${r} ${r * .3}A${r} ${r} 0 0 1 ${-r} ${r * .3}C${-r} 0 ${-r * .8} ${-r * .4} 0 ${-r * 1.6}Z" stroke-width="1" style="fill:#f2b33d;stroke:rgba(140,80,10,.45)"/><circle cx="${x - r * .35}" cy="${y}" r="${r * .3}" stroke="none" style="fill:#fff3c8"/>`;
const bee = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="none"><ellipse cx="-3" cy="-9" rx="5" ry="7" style="fill:#f4fbff;opacity:.85"/><ellipse cx="4" cy="-9" rx="5" ry="7" style="fill:#f4fbff;opacity:.85"/><ellipse rx="10" ry="7" style="fill:#f2c045"/><path d="M-3 -6.6V6.6M3 -6.4V6.4" stroke-width="2.6" style="stroke:#4a3322"/><circle cx="9" cy="-1" r="1.2" style="fill:#4a3322"/></g>`;

const crystal = (x, y, r, a = 0) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 ${-r * 1.6}L${r * .7} 0L0 ${r * 1.6}L${-r * .7} 0Z" stroke-width="1" style="fill:#e8f6fd;stroke:rgba(90,150,190,.6)"/><path d="M0 ${-r * 1.6}V${r * 1.6}" stroke-width=".8" style="stroke:rgba(120,180,215,.6)"/></g>`;
const ribbon = (x, y, w, col, op) => `<path d="M${x - w} ${y}c${w * .3} ${-w * .5} ${w * .6} ${w * .3} ${w} ${-w * .15}s${w * .6} ${-w * .4} ${w} 0" stroke-width="6" style="fill:none;stroke:${col};opacity:${op}"/>`;

/** Behind the flower: a rainbow halo for Prismatic, glows and the moon. */
function traitsBehind(has, prism, x, y, R) {
  let o = '';
  if (has('auroral')) o += ribbon(x, y - R - 6, R + 26, '#8fe0b8', .55) + ribbon(x + 6, y - R + 6, R + 22, '#c3a6f0', .45);
  if (has('radiant')) o += ['#c3a6f0', '#8fe0b8', '#a9cfdc'].map((c, i) => `<circle cx="${x}" cy="${y}" r="${R + 26 - i * 6}" stroke-width="2.5" style="fill:none;stroke:${c};opacity:.6"/>`).join('');
  if (has('iridescent') && !prism) o += RAINBOW.map((c, i) => `<path d="M${x - R - 14 + i * 3} ${y + 4}A${R + 14 - i * 3} ${R + 14 - i * 3} 0 0 1 ${x + R + 14 - i * 3} ${y + 4}" stroke-width="3" style="fill:none;stroke:${c};opacity:.55"/>`).join('');
  if (prism) o += RAINBOW.map((c, i) => `<circle cx="${x}" cy="${y}" r="${R + 22 - i * 5}" stroke="none" style="fill:${c};opacity:.55"/>`).join('');
  else if (has('starlit')) o += `<circle cx="${x}" cy="${y}" r="${R + 16}" stroke="none" style="fill:#f6d37a;opacity:.3"/><circle cx="${x}" cy="${y}" r="${R + 6}" stroke="none" style="fill:#fff1c4;opacity:.4"/>`;
  if (has('gilded')) o += `<circle cx="${x}" cy="${y}" r="${R + 10}" stroke-width="3" style="fill:none;stroke:#e2b448;opacity:.55"/>`;
  if (has('moonlit')) o += crescent(x - R - 16, y - R - 8, 11);
  return o;
}
/** In front of the flower. */
function traitsFront(has, prism, x, y, R) {
  let o = '';
  if (has('breezy')) {
    o += `<path d="M${x - R - 30} ${y + 14}q16 -12 30 -2t30 -2" stroke-width="2" style="stroke:#e9a49c;opacity:.85"/><path d="M${x + 8} ${y - R - 14}q14 -10 28 0t26 -4" stroke-width="2" style="stroke:#bcaadf;opacity:.85"/>`
      + `<path transform="translate(${x + R + 18} ${y - R + 2}) rotate(30)" d="M0 -7C5 -3 5 3 0 7C-5 3 -5 -3 0 -7Z" stroke="none" style="fill:#e9a49c"/>`
      + `<path transform="translate(${x - R - 14} ${y - 6}) rotate(-40)" d="M0 -6C4 -2 4 2 0 6C-4 2 -4 -2 0 -6Z" stroke="none" style="fill:#f2c45c"/>`;
  }
  if (has('pollinated')) {
    o += [[-.55, -.75], [.7, -.5], [-.8, .35], [.5, .75], [.05, -1.05]].map(([a, b]) => `<circle cx="${x + a * (R + 10)}" cy="${y + b * (R + 10)}" r="2.6" stroke="none" style="fill:#f2c045"/>`).join('')
      + `<g transform="translate(${x + R + 6} ${y + R * .5 + 10}) rotate(18) scale(.62)" stroke="none"><ellipse cx="-9" cy="-6" rx="9" ry="12" style="fill:#f2b553"/><ellipse cx="9" cy="-6" rx="9" ry="12" style="fill:#f2b553"/><ellipse cx="-6" cy="8" rx="6" ry="7" style="fill:#e98a52"/><ellipse cx="6" cy="8" rx="6" ry="7" style="fill:#e98a52"/><ellipse cx="-10" cy="-8" rx="3.5" ry="5" style="fill:#fff6e2;opacity:.55"/><ellipse cx="10" cy="-8" rx="3.5" ry="5" style="fill:#fff6e2;opacity:.55"/><path d="M0 -12V14M0 -12l-5 -9M0 -12l5 -9" stroke-width="2.4" style="stroke:#4a3322"/></g>`;
  }
  if (has('honeyed')) o += honey(x - R * .3, y + R * .45, 4.5) + honey(x + R * .5, y + R * .2, 3.8) + bee(x - R - 10, y + R * .6 + 6, .7);
  if (has('dewy')) o += bead(x - R * .45, y - R * .5, 5.5) + bead(x + R * .55, y - R * .1, 5) + bead(x - R * .1, y + R * .55, 4.5) + bead(x + 22, 166, 5);
  if (has('frosted')) o += flake(x - R * .6, y - R * .1, 5) + flake(x + R * .2, y - R * .65, 4) + flake(x + R * .7, y + R * .45, 4.5) + flake(x - 26, 172, 4);
  if (has('blossoming')) o += blossom(x + R + 20, y - R - 6, 4, '#f6c8d4') + blossom(x - R - 22, y - R * .2, 3.4, '#fbf3e4') + blossom(x + R + 6, y + R + 4, 3, '#cdb8ff');
  if (has('gilded')) o += [[-.9, -.2], [.85, -.55], [-.35, .95], [.6, .8]].map(([a, b]) => `<path transform="translate(${x + a * (R + 4)} ${y + b * (R + 4)}) rotate(${a * 60})" d="M-3 -1.5L3 -2.5L2 2L-2.5 1.5Z" stroke="none" style="fill:#e8bb4a"/>`).join('');
  if (has('crystalline')) o += crystal(x - R - 8, y - 4, 5, -15) + crystal(x + R + 10, y + 6, 4, 20) + crystal(x + 4, y - R - 12, 3.5, 5);
  if (has('cosy')) o += `<path d="M${x - 12} 176q12 6 24 0v6q-12 6 -24 0Z" stroke-width="1" style="fill:#e98a8a;stroke:rgba(120,40,40,.4)"/><path d="M${x + 6} 180l3 14h-6l-2 -12" stroke-width="1" style="fill:#e98a8a;stroke:rgba(120,40,40,.4)"/><path d="M${x - 7} 178v5M${x - 1} 179v5M${x + 5} 178.5v5" stroke-width="1.3" style="stroke:#fbf3e4"/>`;
  if (has('snowy')) o += `<path d="M${x - R * .85} ${y - R * .55}c${R * .2} ${-R * .55} ${R * 1.5} ${-R * .55} ${R * 1.7} 0c${-R * .25} ${-R * .1} ${-R * .35} ${R * .12} ${-R * .55} 0c${-R * .2} ${R * .15} ${-R * .45} ${-R * .05} ${-R * .6} ${R * .05}c${-R * .2} ${-R * .1} ${-R * .4} ${R * .1} ${-R * .55} ${-R * .05}Z" stroke-width="1" style="fill:#fbfdff;stroke:rgba(120,160,190,.5)"/>`
    + flake(x + R + 12, y - R + 6, 4) + flake(x - R - 10, y + 8, 3.5);
  if (has('celestial')) {
    o += `<ellipse cx="${x}" cy="${y}" rx="${R + 20}" ry="${(R + 20) * .3}" transform="rotate(-14 ${x} ${y})" stroke-width="1.6" stroke-dasharray="2 5" style="fill:none;stroke:#fff1c4;opacity:.9"/>`
      + star4(x + R + 18, y - 8, 4.5, '#fff1c4') + star4(x - R - 16, y + 12, 4, '#cdb8ff');
  }
  if (has('starlit') || prism) o += star4(x - R - 12, y - R + 4, 8, '#f6cf5c') + star4(x + R + 14, y - 10, 6, '#f6cf5c') + star4(x + 6, y - R - 18, 5, '#fff1c4');
  return o;
}

// Rare mutations recolour the whole plant (leaves too) before thirst greys it.
const TINT = { golden: ['#e6b43c', 40], twilight: ['#7a63b8', 68], frostbloom: ['#b6dcf0', 45] };

/** Draw a plot. ground=true plants it in the soil bed instead of a pot; bare=true draws no pot or soil at all
    (a pressed flower in the herbarium). */
export function art(p, now, loves, ground, bare) {
  const k = KINDS[p.kind] || KINDS.daisy;
  const g = growthAt(p, now, loves), s = stageOf(g), ex = extrasOf(g);
  const thirsty = !hydrated(p, now);
  const dry = s > 0 && thirsty;
  // Mutations are only caught from Sprout on, so seeds never show them.
  const mut = s > 0 && Array.isArray(p.up?.mut) ? p.up.mut.filter(id => Object.hasOwn(TRAITS, id)) : [];
  const has = id => mut.includes(id);
  const prism = s > 0 && Array.isArray(p.up?.mut) && prismatic(p);
  const tint = TINT[Object.keys(TINT).find(has)];
  const tinted = x => tint ? `color-mix(in srgb,${x} ${tint[1]}%,${tint[0]})` : x;
  const c = x => dry ? `color-mix(in srgb,${tinted(x)} 45%,#9a9a9a)` : tinted(x);
  const cactus = p.kind === 'cactus';   // a cactus doesn't droop sideways, and its flower sits on its body
  const tx = 100 + (dry && !cactus ? 14 : 0);
  const ty = cactus ? (s ? CACTUS_TOP[s] + 2 : 190) : [190, 166, 140, 112, 96, 88][s] + (dry ? 10 : 0);
  const tilt = dry ? 28 : 0;

  let o = bare ? '' : ground ? GROUND
    : `<ellipse cx="100" cy="254" rx="66" ry="6" stroke="none" style="fill:rgba(20,12,4,.24)"/>`
    // a glazed clay pot: its own colour, a shaded right side, a soft gleam on the left, a lit rim
    + `<path d="M48 204L60 252H140L152 204Z" style="fill:${k.pot}"/>`
    + `<path d="M116 204L120 252H140L152 204Z" stroke="none" style="fill:rgba(40,20,8,.2)"/>`
    + `<path d="M48 205L60 252H72L60 205Z" stroke="none" style="fill:rgba(255,248,230,.16)"/>`
    + `<path d="M64 212L71 244" stroke-width="4.5" style="stroke:#fff8ec;opacity:.45"/>`
    + `<path d="M50 207H150" stroke-width="3" style="stroke:rgba(40,20,8,.22)"/>`
    + `<rect x="40" y="190" width="120" height="16" rx="5" style="fill:${k.pot}"/>`
    + `<path d="M44 194H156" stroke-width="2.5" style="stroke:rgba(255,248,230,.4)"/>`
    + `<path d="M126 191H157V202Q157 205 154 205H126Z" stroke="none" style="fill:rgba(40,20,8,.16)"/>`
    + `<ellipse cx="100" cy="192" rx="54" ry="4.5" style="fill:${thirsty ? '#a8825c' : '#3f2817'}"/>`
    + (thirsty ? `<path d="M70 192l6 -2M118 191l7 2M92 193l5 -1" stroke-width="1.2" style="stroke:#6e4e30"/>`
      : `<path d="M64 191q8 -2 16 0M120 191q7 -1.6 14 0" stroke-width="1.4" style="stroke:#9cc9e4;opacity:.75"/>`
        + `<g stroke="none" style="fill:#6b4a30"><circle cx="78" cy="193" r="1.2"/><circle cx="112" cy="192.5" r="1"/><circle cx="132" cy="193" r="1.1"/></g>`);

  const R = cactus ? (s >= 4 ? 22 : 16) : s >= 4 ? 40 * (s === 4 ? .8 : 1) : s === 3 ? 22 : 16;
  if (mut.length) o += traitsBehind(has, prism, tx, ty, R);

  if (s === 0) {
    o += `<ellipse cx="100" cy="186" rx="8" ry="5.5" transform="rotate(-18 100 186)" style="fill:#b98b5c"/><ellipse cx="98" cy="184.5" rx="3.5" ry="1.8" transform="rotate(-18 98 184.5)" stroke="none" style="fill:#e3c08f"/>`;
  } else if (cactus) {
    o += cactusBody(s, ex, c, s >= 5 && !dry);
    if (s === 3) o += `<g transform="translate(${tx} ${ty})"><ellipse cy="-5" rx="5" ry="7" ${fill(c('#f08aa8'))}/><ellipse cx="-1.5" cy="-7" rx="1.6" ry="3" stroke="none" ${fill('rgba(255,240,245,.6)')}/></g>`;
    if (s >= 4) o += `<g transform="translate(${tx} ${ty}) scale(${s === 4 ? .8 : 1})">${HEAD.cactus(c)}</g>`;
    if (dry) o += `<path transform="translate(${tx + 30} ${ty - 22})" d="M0 -9C4 -3 6 1 6 3A6 6 0 0 1 -6 3C-6 1 -4 -3 0 -9Z" stroke-width="1" style="fill:#bcdcef;stroke:rgba(60,110,140,.45)"/>`;
  } else {
    for (let i = 0; i < ex; i++) {
      const [x, y] = SIDE[i];
      o += stemPath(`M98 182Q${x} 182 ${x} ${y}`, c);
      o += `<g transform="translate(${x} ${y}) rotate(${tilt}) scale(.55)">${HEAD[p.kind](c)}</g>`;
    }
    o += stemPath(`M100 192Q94 ${(192 + ty) / 2} ${tx} ${ty}`, c);
    if (s === 1) o += leaf(tx, ty, -150, 22, c) + leaf(tx, ty, -30, 22, c);
    if (s >= 2) o += leaf(97, 176, -160, 34, c) + leaf(98, 160, -20, 32, c);
    if (s === 2) o += leaf(tx, ty, -125, 15, c) + leaf(tx, ty, -55, 15, c);
    if (s >= 3) o += leaf(98, 144, -155, 27, c);
    if (s >= 5) o += leaf(99, 128, -25, 24, c);
    if (s === 3) o += `<g transform="translate(${tx} ${ty}) rotate(${tilt})">${bud(k.petal, c)}</g>`;
    if (s >= 4) o += `<g transform="translate(${tx} ${ty}) rotate(${tilt}) scale(${s === 4 ? .8 : 1})">${HEAD[p.kind](c)}</g>`;
    if (s >= 5 && !dry) o += SPARK.map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 -7L1.8 -1.8L7 0L1.8 1.8L0 7L-1.8 1.8L-7 0L-1.8 -1.8Z" stroke="none" style="fill:#fff1c0"/><circle transform="translate(${x} ${y})" r="7" stroke="none" style="fill:#ffe39a;opacity:.3"/>`).join('');
    if (dry) o += `<path transform="translate(${tx + 30} ${ty - 28})" d="M0 -9C4 -3 6 1 6 3A6 6 0 0 1 -6 3C-6 1 -4 -3 0 -9Z" stroke-width="1" style="fill:#bcdcef;stroke:rgba(60,110,140,.45)"/><circle transform="translate(${tx + 28} ${ty - 26})" r="1.6" stroke="none" style="fill:#fff"/>`;
  }
  if (mut.length) o += traitsFront(has, prism, tx, ty, R);
  const traitLabel = mut.length ? `, ${mut.map(id => TRAITS[id].name.toLowerCase()).join(', ')}${prism ? ', prismatic' : ''}` : '';
  return svgWrap(ground || bare ? '0 36 200 172' : '0 0 200 260', `${esc(k.label)}, ${STAGE[s].toLowerCase()}${dry ? ', thirsty' : ''}${traitLabel}`, o);
}

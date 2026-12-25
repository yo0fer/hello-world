// The street, its shops and the people in them. Everything is drawn from a short description in the client file.
import { esc, drawing } from './dom.js';

const hex = (c, or) => (/^#[0-9a-f]{6}$/i.test(c ?? '') ? c : or);
const mix = (c, to, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - t) + parseInt(to.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const light = (c) => [1, 3, 5].reduce((s, i, n) => s + parseInt(c.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][n], 0) > 150;
const dark = (c, t = 0.22) => mix(c, '#0a1420', t), pale = (c, t = 0.25) => mix(c, '#ffffff', t);
/** A color by day and the same surface at night. */
const p = (c) => (/^#/.test(c) ? `light-dark(${c}, ${mix(c, '#0b1626', 0.46)})` : c);
let n = 0;

const PROPS = {
  van: (a) => `<g transform="translate(150 262)"><path d="M0 34V10q0-6 6-6h40q5 0 8 4l12 14 10 3q4 1 4 5v4z" fill="${p(a)}"/><path d="M0 34V24h80v10z" fill="${p(dark(a))}"/><path d="M48 9q4 0 6 3l8 10H46V9z" fill="var(--glass)"/><path d="M8 11h30v9H8z" fill="#fff" opacity=".85"/><circle cx="18" cy="35" r="8" fill="#20252b"/><circle cx="18" cy="35" r="3" fill="#aab2b8"/><circle cx="63" cy="35" r="8" fill="#20252b"/><circle cx="63" cy="35" r="3" fill="#aab2b8"/></g>`,
  bike: (a) => `<g transform="translate(168 268)" fill="none" stroke-width="3"><circle cx="12" cy="24" r="11" stroke="#2a3138"/><circle cx="50" cy="24" r="11" stroke="#2a3138"/><path d="M12 24l10-16h20l8 16M22 8l10 16 10-16M32 24H12M18 4h8M42 8l-2-7h8" stroke="${p(a)}" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  bread: (a) => `<g transform="translate(168 250)"><path d="M4 20h44l-5 28H9z" fill="#b98a54"/><path d="M4 20h44l-1 6H5z" fill="#94683a"/><path d="M12 22L20 0q5-3 8 2l-6 20zM26 22l9-20q6-2 8 3l-7 17z" fill="#e2a95b"/><path d="M19 6l5 2M17 12l5 2M34 7l5 2M31 13l6 2" stroke="#a8692a" stroke-width="2"/><path d="M8 30l34 2M9 38l32 2" stroke="#94683a" stroke-width="2"/></g>`,
  keys: (a) => `<g transform="translate(176 236)"><path d="M17 26h6v38h-6z" fill="#7b5a3c"/><path d="M0 0h40v28H0z" fill="#fff"/><path d="M0 0h40v9H0z" fill="${p(a)}"/><circle cx="13" cy="18" r="4" fill="none" stroke="#33414a" stroke-width="2.4"/><path d="M17 18h12v4M25 18v3" stroke="#33414a" stroke-width="2.4" fill="none"/></g>`,
  fence: (a) => `<g transform="translate(140 252)">${[0, 14, 28, 42, 56, 70].map((x) => `<path d="M${x} 48V8l5-7 5 7v40z" fill="${p(pale(a, 0.1))}"/><path d="M${x + 7} 48V4l3 4v40z" fill="${p(dark(a))}"/>`).join('')}<path d="M-3 16h88v5H-3zM-3 34h88v5H-3z" fill="${p(dark(a, 0.3))}"/></g>`,
  dog: (a) => `<g transform="translate(166 252)"><path d="M10 48V30q0-10 10-12l14-2 6-12 7 5 7 1q2 7-6 9l-3 9v20h-7V36l-13 1v11z" fill="#8a5a36"/><path d="M32 16l7-2 4 6-8 3z" fill="${p(a)}"/><circle cx="46" cy="11" r="1.6" fill="#1b1410"/><path d="M39 5l-3 9 6-3z" fill="#60391d"/><path d="M11 32Q2 28 4 18" fill="none" stroke="#8a5a36" stroke-width="4" stroke-linecap="round"/></g>`,
  bench: (a) => `<g transform="translate(144 264)"><path d="M0 0h70v6H0zM0 9h70v6H0z" fill="${p(a)}"/><path d="M-2 20h74v6H-2z" fill="${p(dark(a, 0.12))}"/><path d="M6 0v36M64 0v36" stroke="#2f3942" stroke-width="4"/></g>`,
  plant: (a) => `<g transform="translate(182 244)"><path d="M6 36h28l-4 20H10z" fill="${p(a)}"/><path d="M6 36h28l-1 6H7z" fill="${p(dark(a))}"/><path d="M20 36Q6 26 4 8q14 6 16 28zM20 36Q18 14 26 0q8 16-6 36zM20 36q4-18 18-22 0 16-18 22z" fill="#3c7d4c"/><path d="M20 36q4-18 18-22 0 16-18 22z" fill="#2c6339"/></g>`,
};

const topOf = (look) => 146 - (Math.min(3, Math.max(1, look.floors ?? 2)) - 1) * 64, ridge = { parapet: 44, gable: 68, sawtooth: 38 };
/** One storefront. 240 wide, feet at y = 300. */
export function building(look = {}, { sign = look.sign ?? '', lit = false, papered = false } = {}) {
  const id = 'b' + ++n, wall = hex(look.wall, '#b9654a'), trim = hex(look.trim, '#f1e7d3'), accent = hex(look.accent, '#1f6f5c'), floors = Math.min(3, Math.max(1, look.floors ?? 2)), top = topOf(look);
  const shade = dark(wall), glass = lit ? 'var(--lamp)' : 'var(--glass)', text = String(sign).slice(0, 22), size = Math.min(23, 196 / Math.max(6, text.length * 0.56));
  const roof = {
    flat: `<path d="M6 ${top - 12}h228v14H6z" fill="${p(trim)}"/><path d="M6 ${top - 2}h228v5H6z" fill="${p(dark(trim, 0.3))}"/>`,
    parapet: `<path d="M10 ${top + 2}v-14h52v-14h28v-12h60v12h28v14h52v14z" fill="${p(wall)}"/><path d="M178 ${top - 12}h52v14h-52z" fill="${p(shade)}"/><path d="M6 ${top - 16}h56v6H6zM60 ${top - 30}h32v6H60zM86 ${top - 42}h68v6H86zM148 ${top - 30}h32v6h-32zM178 ${top - 16}h56v6h-56z" fill="${p(trim)}"/>`,
    gable: `<path d="M10 ${top + 2}L120 ${top - 62}l110 64z" fill="${p(wall)}"/><path d="M120 ${top - 62}l110 64h-26L120 ${top - 40}z" fill="${p(shade)}"/><path d="M2 ${top + 4}L120 ${top - 66}l118 70-6 6L120 ${top - 52} 8 ${top + 10}z" fill="${p(trim)}"/><circle cx="120" cy="${top - 18}" r="13" fill="${glass}" stroke="${p(trim)}" stroke-width="5"/>`,
    sawtooth: `<path d="M10 ${top + 2}${[0, 1, 2, 3].map((i) => `L${10 + i * 55} ${top - 34}L${10 + (i + 1) * 55} ${top}`).join('')}V${top + 2}z" fill="${p(wall)}"/>${[0, 1, 2, 3].map((i) => `<path d="M${10 + i * 55} ${top - 36}l57 36v6l-57-36z" fill="${p(trim)}"/>`).join('')}`,
  }[look.roof] ?? '';
  const upper = Array.from({ length: floors - 1 }, (_, f) => [26, 98, 170].map((x) => { const y = top + 14 + f * 64; return `<path d="M${x - 4} ${y - 5}h52v5h-52z" fill="${p(trim)}"/><rect x="${x}" y="${y}" width="44" height="40" fill="${p(dark(trim, 0.15))}"/><rect x="${x + 4}" y="${y + 3}" width="36" height="34" fill="${glass}"/><path d="M${x + 4} ${y + 24}l22-21h9L${x + 4} ${y + 33}z" fill="#fff" opacity=".28"/><path d="M${x + 21} ${y + 3}h3v34h-3zM${x + 4} ${y + 18}h36v3H${x + 4}z" fill="${p(trim)}"/><path d="M${x - 3} ${y + 40}h50v5h-50z" fill="${p(trim)}"/><path d="M${x - 3} ${y + 44}h50v4h-50z" fill="#0a1420" opacity=".2"/>`; }).join('')).join('');
  const doorAt = { left: 24, center: 97, right: 170 }[look.door] ?? 170, panes = { left: [[84, 136]], center: [[22, 66], [152, 66]], right: [[22, 138]] }[look.door] ?? [[22, 138]];
  const windows = panes.map(([x, w]) => `<rect x="${x}" y="218" width="${w}" height="70" fill="${p(dark(accent, 0.1))}"/><rect x="${x + 5}" y="222" width="${w - 10}" height="54" fill="${glass}"/><path d="M${x + 5} ${264}l40-42h18l-52 54h-6z" fill="#fff" opacity=".25"/>${w > 100 ? `<path d="M${x + w / 2 - 2} 222h4v54h-4z" fill="${p(dark(accent, 0.1))}"/>` : ''}`).join('');
  const paper = papered ? panes.map(([x, w]) => { const n = Math.max(1, Math.round((w - 10) / 42)), s = (w - 10) / n; return Array.from({ length: n }, (_, i) => `<path d="M${x + 5 + i * s} ${222 + (i % 2) * 2}h${s + 1}v${53 - (i % 2) * 3}h${-s - 1}z" fill="${p(i % 2 ? '#c4a26e' : '#cfae7b')}"/><path d="M${x + 5 + i * s + s * 0.3} 222l${s * 0.24} 52" stroke="${p('#b08e5b')}" stroke-width="1.2" fill="none"/>`).join(''); }).join('') : '';
  const door = `<rect x="${doorAt - 4}" y="212" width="54" height="88" fill="${p(dark(accent, 0.25))}"/><rect x="${doorAt}" y="216" width="46" height="84" fill="${p(accent)}"/><rect x="${doorAt + 7}" y="223" width="32" height="42" fill="${glass}"/><path d="M${doorAt + 7} 252l26-29h6v7l-32 35z" fill="#fff" opacity=".25"/><circle cx="${doorAt + 39}" cy="274" r="2.6" fill="${p(trim)}"/>`;
  const stripes = Array.from({ length: 11 }, (_, i) => `<path d="M${12 + i * 20} 0h10v26h-10z" fill="${look.awning === 'flat' ? 'transparent' : p('#ffffff')}"/>`).join('');
  const hem = look.awning === 'scallop' ? Array.from({ length: 11 }, (_, i) => `<path d="M${12 + i * 20 - 2} 206h20q-1 12-10 12t-10-12z" fill="${p(i % 2 ? '#ffffff' : accent)}"/>`).join('') : '';
  const awning = look.awning === 'none' ? '' : `<g clip-path="url(#${id})"><path d="M8 180h224v26H8z" fill="${p(accent)}"/><g transform="translate(-6 180) skewX(-6)">${stripes}</g><path d="M8 180h224v7H8z" fill="#0a1420" opacity=".16"/></g>${hem}<path d="M16 ${look.awning === 'scallop' ? 216 : 206}h208v10H16z" fill="#0a1420" opacity=".16"/>`;
  const siding = Array.from({ length: Math.floor((300 - top) / 13) }, (_, i) => `M10 ${top + 10 + i * 13}h220`).join('');
  return `<clipPath id="${id}"><path d="M20 180h200l12 26H8z"/></clipPath><path d="M24 300h216l12 8H20z" fill="#0a1420" opacity=".18"/>
<path d="M10 ${top}h220v${300 - top}H10z" fill="${p(wall)}"/><path d="${siding}" stroke="${p(shade)}" stroke-width="1" opacity=".35"/><path d="M212 ${top}h18v${300 - top}h-18z" fill="${p(shade)}" opacity=".55"/><path d="M10 ${top}h5v${300 - top}h-5z" fill="${p(pale(wall))}" opacity=".6"/>
${roof}${upper}<path d="M10 288h220v12H10z" fill="${p(dark(wall, 0.4))}"/>${windows}${paper}${door}${awning}
<path d="M14 150h212v28H14z" fill="${p(accent)}"/><path d="M14 150h212v3H14z" fill="${p(pale(accent))}"/><path d="M14 175h212v3H14z" fill="${p(dark(accent, 0.35))}"/><text x="120" y="${164 + size * 0.36}" text-anchor="middle" font-family="Overpass, 'Highway Gothic', Arial, sans-serif" font-weight="800" font-size="${size.toFixed(1)}" fill="${light(accent) ? '#14211b' : '#fff'}">${esc(text)}</text>
${(PROPS[look.prop] ?? (() => ''))(accent)}`;
}
export const shop = (look, o = {}) => drawing(`<svg viewBox="0 ${topOf(look) - (ridge[look.roof] ?? 14) - 12} 240 ${326 - topOf(look) + (ridge[look.roof] ?? 14)}" role="img" aria-label="${esc(o.label ?? 'Storefront')}" class="shopfront">${building(look, o)}</svg>`);

const HAIR = { black: '#23201f', dark: '#3a2b22', brown: '#5b3a26', copper: '#b4602f', grey: '#9aa0a3', white: '#e8e6e1', blond: '#d8ae62', red: '#a8482a' };
/** A person, shoulders up. mood 0 to 10: their face shows how the conversation is going. */
export function portrait(look = {}, { mood = 5, ground = '#c9d6d2', label = '' } = {}) {
  const skin = hex(look.skin, '#d9a57c'), hair = hex(HAIR[look.hair] ?? look.hair, '#3a2b22'), top = hex(look.top, '#3b6c8c'), s = look.style ?? 'short', x = String(look.extra ?? ''), low = dark(skin, 0.18), id = 'p' + ++n;
  const back = {
    bob: `<path d="M29 46q-3-30 21-30t21 30l2 22H27z"/>`, long: `<path d="M28 48q-4-33 22-33t22 33l6 40H22z"/>`, curly: `<path d="M50 11q9-3 14 4 9 0 9 10 6 6 1 14 3 9-5 14l-4 10H35l-4-10q-8-5-5-14-5-8 1-14 0-10 9-10 5-7 14-4z"/>`,
    bun: `<circle cx="50" cy="13" r="10"/><path d="M29 44q-2-27 21-27t21 27v8H29z"/>`, ponytail: `<path d="M66 28q18 4 14 34-1 9-8 11 3-26-8-32z"/><path d="M29 44q-2-27 21-27t21 27v6H29z"/>`, braids: `<path d="M29 44q-2-28 21-28t21 28v6H29zM28 50q-6 12-2 34h8q-4-18 0-32zM72 50q6 12 2 34h-8q4-18 0-32z"/>`, scarf: `<path d="M27 48q-3-34 23-34t23 34q1 18 8 28-14 10-31 10T19 76q7-10 8-28z"/>`,
  }[s] ?? '';
  const front = {
    short: `<path d="M30 42q-3-25 20-25t20 25q-3-10-9-13-12 4-25-1-4 5-6 14z"/>`, bob: `<path d="M30 46q0-24 20-25 20 1 20 25-4-11-11-15-9 5-20 5-6 3-9 10z"/>`, long: `<path d="M30 48q-1-27 20-27t20 27q-3-13-12-19-9 9-24 9-3 4-4 10z"/>`, bun: `<path d="M31 42q0-20 19-21 19 1 19 21-6-13-19-13T31 42z"/>`, ponytail: `<path d="M31 42q0-20 19-21 19 1 19 21-5-14-14-14-12 1-24 14z"/>`,
    braids: `<path d="M31 42q1-20 19-21 18 1 19 21-7-13-19-15-12 2-19 15z"/>`, curly: `<path d="M31 43q-2-9 4-12 1-7 9-6 6-5 12 0 8-1 9 6 6 3 4 12-3-7-8-8-5 3-11 1-6 3-11 0-5 1-8 7z"/>`, scarf: `<path d="M29 48q0-28 21-28t21 28q-4-15-21-15T29 48z"/>`,
    cap: `<path d="M29 38q0-22 21-22t21 22z"/><path d="M26 38q24-7 50 1 3 3-1 4-24-7-48-1-4-1-1-4z" fill="${dark(hair, 0.35)}"/>`, bald: `<path d="M30 44q-2-6 0-12 2 3 2 11zM70 44q2-6 0-12-2 3-2 11z"/>`,
  }[s] ?? '';
  const smile = Math.max(-3, Math.min(6, (mood - 4) * 1.1)), brow = mood < 3 ? 1.6 : mood > 6.5 ? -1 : 0;
  const has = (k) => x.includes(k);
  return drawing(`<svg viewBox="0 0 100 100" class="portrait" role="img" aria-label="${esc(label)}"><clipPath id="${id}"><rect width="100" height="100" rx="8"/></clipPath><g clip-path="url(#${id})"><path d="M0 0h100v100H0z" fill="${hex(ground, '#c9d6d2')}"/><path d="M0 0h100v100z" fill="#fff" opacity=".12"/>
<g fill="${dark(hair, 0.12)}">${back}</g><path d="M43 62h14v16q-7 7-14 0z" fill="${low}"/><path d="M14 100q1-21 22-24l7-3q7 7 14 0l7 3q21 3 22 24z" fill="${top}"/><path d="M62 74l2 2q21 3 22 24H70q2-16-8-26z" fill="#0a1420" opacity=".16"/>${has('apron') ? `<path d="M36 100V80l5-5 3 9h12l3-9 5 5v20z" fill="#f3efe6"/>` : `<path d="M43 73q7 8 14 0l3 3-10 9-10-9z" fill="${pale(top, 0.35)}"/>`}
<ellipse cx="30.500" cy="48" rx="3.600" ry="5" fill="${low}"/><ellipse cx="69.500" cy="48" rx="3.600" ry="5" fill="${low}"/><path d="M31 44q0-22 19-22t19 22q0 24-19 25-19-1-19-25z" fill="${skin}"/><path d="M58 24q11 5 11 20 0 24-19 25 13-8 13-26 0-12-5-19z" fill="${low}" opacity=".5"/>
${has('beard') ? `<path d="M31 48q3 8 8 8 11-5 22 0 5 0 8-8 0 23-19 24-19-1-19-24z" fill="${hair}"/>` : ''}<path d="M50 46q3 7 1 9h-3" fill="none" stroke="${dark(skin, 0.35)}" stroke-width="1.500" stroke-linecap="round"/>
<g fill="#1d1a1a"><ellipse cx="42" cy="46" rx="2.100" ry="2.500"/><ellipse cx="58" cy="46" rx="2.100" ry="2.500"/></g><path d="M37.500 ${40 + brow}q4-2.400 8 0M54.500 40q4-2.400 8 ${brow}" fill="none" stroke="${dark(hair, 0.2)}" stroke-width="1.900" stroke-linecap="round"/><path d="M43 ${60 - smile / 4}q7 ${smile} 14 0" fill="none" stroke="${has('beard') ? '#f0d9c8' : dark(skin, 0.5)}" stroke-width="2" stroke-linecap="round"/>
${has('moustache') ? `<path d="M41 58q5-5 9-2 4-3 9 2-5 2-9 0-4 2-9 0z" fill="${hair}"/>` : ''}<g fill="${hair}">${front}</g>${has('glasses') ? `<g fill="none" stroke="#2a3036" stroke-width="1.700"><circle cx="42" cy="46" r="6.200"/><circle cx="58" cy="46" r="6.200"/><path d="M48.200 46h3.600M35.800 45l-5-1M64.200 45l5-1"/></g>` : ''}${has('earrings') ? `<circle cx="30" cy="55" r="1.800" fill="#e7b93c"/><circle cx="70" cy="55" r="1.800" fill="#e7b93c"/>` : ''}${has('headset') ? `<path d="M29 46q0-28 21-28t21 28" fill="none" stroke="#2a3036" stroke-width="3"/><rect x="25" y="43" width="7" height="12" rx="3" fill="#2a3036"/><path d="M29 54q2 10 13 9" fill="none" stroke="#2a3036" stroke-width="2"/>` : ''}</g></svg>`);
}

/** The town behind the shops, repeated along the street. */
const TOWN = `<path d="M0 230q60-50 130-34t120-22q90-40 170 14t170 4q80-34 150 8v200H0z" fill="var(--hill)"/><g fill="var(--far)"><path d="M40 300v-86h50v-22h34v108zM150 300v-130l26-20 26 20v130zM260 300v-70h70v70zM352 300v-118h44v118zM410 300v-60h60v60zM600 300v-98h38v-16h30v114z"/><path d="M520 300l10-96h26l10 96h-8l-8-84h-14l-8 84z"/><ellipse cx="543" cy="186" rx="38" ry="24"/><path d="M505 184q38-44 76 0z"/><path d="M174 118h4v34h-4z"/></g>`;
const lamp = (x) => `<g transform="translate(${x} 0)"><path d="M-3 312V150h6v162z" fill="#2b3a35"/><path d="M-8 312h16v6H-8z" fill="#1c2824"/><path d="M0 152q0-18 18-18" fill="none" stroke="#2b3a35" stroke-width="5"/><path d="M10 132h18l4 12H6z" fill="#2b3a35"/><path d="M8 144h22l-4 6H12z" fill="var(--lamp)"/><path class="glow" d="M10 150h18l34 162h-86z" fill="var(--beam)"/></g>`;
const tree = (x) => `<g transform="translate(${x} 0)"><path d="M-4 312q3-40 0-70h9q-2 30 1 70z" fill="#6b4a34"/><path d="M2 160q30-4 32 24 20 12 4 32-6 22-36 18-32 6-38-18-16-20 4-34 2-24 34-22z" fill="var(--leaf)"/><path d="M34 184q20 12 4 32-6 22-36 18 26-6 30-26 4-14 2-24z" fill="var(--leaf2)"/></g>`;

const SKY = 48;
/** shops: [{ look, sign, lit }]. Returns an SVG whose shops sit at known places, so links can be laid over them. */
export function street(shops, { min = 1000 } = {}) {
  const gap = 34, w = 240, inner = shops.length * (w + gap) + 90, width = Math.max(min, inner), from = 64 + (width - inner) / 2, at = (i) => from + i * (w + gap);
  const town = Array.from({ length: Math.ceil(width / 740) }, (_, i) => `<g transform="translate(${i * 740} 0)">${TOWN}</g>`).join('');
  return {
    width, at, w,
    svg: drawing(`<svg viewBox="0 -${SKY} ${width} ${392 + SKY}" width="${width}" height="${392 + SKY}" class="street-art" aria-hidden="true"><path d="M0 -${SKY}h${width}v${312 + SKY}H0z" fill="var(--sky)"/><circle cx="150" cy="64" r="26" fill="var(--sun)"/>${town}
<path d="M0 300h${width}v34H0z" fill="var(--walk)"/><path d="M0 300h${width}v4H0z" fill="var(--walk2)"/>${Array.from({ length: Math.ceil(width / 62) }, (_, i) => `<path d="M${i * 62 + 14} 304l-12 30" stroke="var(--walk2)" stroke-width="1.500"/>`).join('')}<path d="M0 334h${width}v8H0z" fill="var(--curb)"/><path d="M0 342h${width}v50H0z" fill="var(--road)"/><path d="M0 366h${width}" stroke="#f2c230" stroke-width="3"/><path d="M0 372h${width}" stroke="#f2c230" stroke-width="3"/>
${Array.from({ length: Math.ceil(from / 150) }, (_, i) => tree(from - 34 - i * 150)).join('')}${shops.map((s, i) => `<g transform="translate(${at(i)} 0)" class="lot${s.dim ? ' dim' : ''}">${building(s.look, s)}</g>${i % 2 ? lamp(at(i) + w + gap / 2 - 4) : tree(at(i) + w + gap / 2)}`).join('')}${Array.from({ length: Math.ceil(from / 150) }, (_, i) => (i ? tree(width - from + 24 + i * 150) : '')).join('')}</svg>`),
  };
}

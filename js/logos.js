// Ten logos to choose between, drawn on a 200×200 grid. Each one starts from the language or the country:
// a tone mark, a letter, or something you'd see on the street.
//
// Colours come from CSS (--l-ink, --l-paper, --l-red, --l-jade, --l-gold), so a logo suits light, dark
// and its own tile. The a-* classes say how each part arrives on the opening screen (style.css, "Opening").
import { WORDMARKS } from './wordmarks.js';

const PICK = 'vd.logo.v1'; // on this device only: it's for comparing, so it isn't synced
const n1 = (v) => Math.round(v * 10) / 10;
const polar = (cx, cy, r, deg) => [n1(cx + r * Math.sin((deg * Math.PI) / 180)), n1(cy - r * Math.cos((deg * Math.PI) / 180))];
const after = (s) => `style="--d:${n1(s * 10) / 10}s"`;
const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');

// The six tone marks, drawn round 0,0 about 16 wide.
const MARKS = [
  '<path d="M-7 0H7"/>', '<path d="M-5 -5L5 5"/>', '<path d="M-5 5L5 -5"/>',
  '<path d="M-4.500 -5C-3 -10 5 -9 4 -3C3.500 0 0 0 0 5"/>', '<path d="M-8 2C-5 -5 -2 -3 0 0S5 5 8 -2"/>', '<circle r="2" />',
];

// ---------- 1. Hai thanh: a falling tone and a rising tone make a V ----------
const thanh = `
  <path class="a-fall" ${after(0.1)} fill="var(--l-ink)" d="M30 42C26 28 41 17 54 24C61 28 65 35 68 44L97 134C99 142 91 146 86 139C64 107 42 76 30 42Z"/>
  <path class="a-lift" ${after(0.4)} fill="var(--l-red)" d="M170 42C174 28 159 17 146 24C139 28 135 35 132 44L103 134C101 142 109 146 114 139C136 107 158 76 170 42Z"/>
  <circle class="a-drop" ${after(0.85)} cx="100" cy="174" r="13" fill="var(--l-gold)"/>`;

// ---------- 2. Nón lá: ệ, wearing its hat ----------
const non = `
  <g transform="translate(100 98) scale(.86) translate(-100 -106)">
  <path class="a-rise" ${after(0.1)} fill="none" stroke="var(--l-jade)" stroke-width="21" stroke-linejoin="round" d="M62 141H138A38 38 0 1 0 124 170"/>
  <g class="a-drop" ${after(0.45)}><g transform="rotate(-7 100 80)">
    <path fill="var(--l-gold)" d="M100 18C104 18 107 20 110 24L176 84C180 88 178 93 173 94C126 104 74 104 27 94C22 93 20 88 24 84L90 24C93 20 96 18 100 18Z"/>
    <path fill="none" stroke="var(--l-paper)" stroke-width="3.500" stroke-linecap="round" d="M83 39C94 42 106 42 117 39M65 56C88 61 112 61 135 56M46 74C82 81 118 81 154 74"/>
  </g></g></g>
  <circle class="a-drop" ${after(0.8)} cx="100" cy="186" r="10.5" fill="var(--l-red)"/>`;

// ---------- 3. Phở: the ở in phở is a bowl, a spoon and a curl of steam ----------
const pho = `
  <path class="a-draw" ${after(0.5)} pathLength="1" fill="none" stroke="var(--l-jade)" stroke-width="16" stroke-linecap="round" d="M138 88C160 88 176 74 172 50"/>
  <g class="a-pop" ${after(0.05)}>
    <circle cx="92" cy="124" r="66" fill="var(--l-jade)"/><circle cx="92" cy="124" r="52" fill="var(--l-gold)"/>
  </g>
  <g fill="none" stroke-linecap="round">
    <path class="a-draw" ${after(0.35)} pathLength="1" stroke="#fff3d6" stroke-width="6.500" d="M50 128C64 108 82 148 98 128S124 112 134 124"/>
    <path class="a-draw" ${after(0.42)} pathLength="1" stroke="#fff3d6" stroke-width="6.500" d="M56 144C70 126 86 162 102 144S122 134 128 142"/>
    <path class="a-draw" ${after(0.49)} pathLength="1" stroke="#fff3d6" stroke-width="6.500" d="M72 160C82 150 92 168 106 156"/>
  </g>
  <g class="a-pop" ${after(0.6)}>
    <circle cx="108" cy="94" r="7.500" fill="none" stroke="#2f7a4f" stroke-width="5"/><circle cx="122" cy="108" r="5" fill="none" stroke="#2f7a4f" stroke-width="4.500"/>
    <path fill="none" stroke="#b5352a" stroke-width="7" stroke-linecap="round" d="M62 110C67 98 76 91 88 89"/>
  </g>
  <path class="a-draw" ${after(0.8)} pathLength="1" fill="none" stroke="var(--l-red)" stroke-width="11" stroke-linecap="round" d="M75 25C76 5 112 6 109 26C107 36 93 35 93 47"/>`;

// ---------- 4. Sen: a lotus over a ripple (ngã) and its drop (nặng) ----------
const petal = (deg, fill, s, d) => `<g class="a-bloom" ${after(d)}><path transform="rotate(${deg} 100 132) translate(100 132) scale(${s}) translate(-100 -132)" fill="${fill}" stroke="var(--l-paper)" stroke-width="5" stroke-linejoin="round" d="M100 22C126 54 130 98 100 134C70 98 74 54 100 22Z"/></g>`;
const sen = `
  ${petal(-76, '#a8324a', 0.82, 0.5)}${petal(76, '#a8324a', 0.82, 0.5)}
  ${petal(-52, '#c4495e', 0.92, 0.35)}${petal(52, '#c4495e', 0.92, 0.35)}
  ${petal(-26, '#dc7280', 0.98, 0.2)}${petal(26, '#dc7280', 0.98, 0.2)}
  ${petal(0, '#f0a3a6', 1, 0.05)}
  <path class="a-draw" ${after(0.7)} pathLength="1" fill="none" stroke="var(--l-jade)" stroke-width="10" stroke-linecap="round" d="M44 158C60 142 80 144 100 154S140 166 156 150"/>
  <circle class="a-drop" ${after(1.05)} cx="100" cy="182" r="8" fill="var(--l-jade)"/>`;

// ---------- 5. Trống đồng: the bronze drum's star, ringed with tone marks ----------
const star = times(28, (i) => `${i ? 'L' : 'M'}${polar(100, 100, i % 2 ? 15 : 41, (i * 360) / 28).join(' ')}`);
const trong = `
  <g class="a-turn" ${after(0.05)}>
    <circle cx="100" cy="100" r="92" fill="var(--l-bronze)"/>
    <g fill="none" stroke="var(--l-paper)"><circle cx="100" cy="100" r="84" stroke-width="2.500"/><circle cx="100" cy="100" r="49" stroke-width="2.500"/></g>
    ${times(36, (i) => { const [x, y] = polar(100, 100, 77, i * 10); return `<circle cx="${x}" cy="${y}" r="2.300" fill="var(--l-paper)"/>`; })}
  </g>
  <path class="a-pop" ${after(0.3)} fill="var(--l-paper)" d="${star}Z"/>
  <g class="a-turn back" ${after(0.35)} fill="none" stroke="var(--l-paper)" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round">
    ${times(12, (i) => { const [x, y] = polar(100, 100, 62.5, i * 30); return `<g transform="translate(${x} ${y}) rotate(${i * 30}) scale(.92)">${MARKS[i % 6]}</g>`; })}
  </g>`;

// ---------- 6. Đèn lồng: a Hội An lantern with a V of light ----------
const den = `
  <g class="a-swing" ${after(0.05)}>
    <path fill="none" stroke="var(--l-ink)" stroke-width="5" stroke-linecap="round" d="M92 13C93 3 109 4 107 14C106 20 100 20 100 30"/>
    <path fill="#a62c23" d="M100 36C146 36 172 58 172 84C172 112 140 134 100 134C60 134 28 112 28 84C28 58 54 36 100 36Z"/>
    <path fill="#cf4430" d="M100 36C130 36 148 58 148 84C148 112 126 134 100 134C74 134 52 112 52 84C52 58 70 36 100 36Z"/>
    <path class="a-glow" ${after(0.7)} fill="#ffc861" d="M77 40H123C123 78 115 110 100 134C85 110 77 78 77 40Z"/>
    <path fill="var(--l-gold)" d="M76 30H124A4 4 0 0 1 128 34V38A4 4 0 0 1 124 42H76A4 4 0 0 1 72 38V34A4 4 0 0 1 76 30ZM82 129H118A4 4 0 0 1 122 133V136A4 4 0 0 1 118 140H82A4 4 0 0 1 78 136V133A4 4 0 0 1 82 129Z"/>
    <g fill="none" stroke="var(--l-red)" stroke-width="5" stroke-linecap="round"><path d="M100 142V170M90 142V160M110 142V160"/></g>
    <circle cx="100" cy="184" r="8.500" fill="var(--l-gold)"/>
  </g>`;

// ---------- 7. Con trâu: a water buffalo with the sun between its horns ----------
const trau = `
  <circle class="a-rise" ${after(0.55)} cx="100" cy="50" r="25" fill="var(--l-red)"/>
  <g class="a-rise" ${after(0.05)}>
    <path fill="var(--l-ink)" d="M62 108C46 102 30 107 21 121C36 132 56 130 70 120ZM138 108C154 102 170 107 179 121C164 132 144 130 130 120Z"/>
    <path fill="var(--l-ink)" d="M66 92C84 84 116 84 134 92C137 118 129 140 124 160C122 170 126 176 122 183C114 193 86 193 78 183C74 176 78 170 76 160C71 140 63 118 66 92Z"/>
  </g>
  <path class="a-drop" ${after(0.3)} fill="var(--l-ink)" d="M50 8C10 24 -2 66 24 90C44 107 76 106 100 104C124 106 156 107 176 90C202 66 190 24 150 8C168 32 168 58 148 72C134 82 118 84 100 84C82 84 66 82 52 72C32 58 32 32 50 8Z"/>
  <g class="a-pop" ${after(0.6)}>
    <path fill="none" stroke="var(--l-paper)" stroke-width="3.500" stroke-linecap="round" d="M20 52L32 50M24 70L36 63M37 86L46 75M180 52L168 50M176 70L164 63M163 86L154 75"/>
    <ellipse cx="80" cy="126" rx="5" ry="6" fill="var(--l-paper)"/><ellipse cx="120" cy="126" rx="5" ry="6" fill="var(--l-paper)"/>
    <path fill="none" stroke="var(--l-paper)" stroke-width="5" stroke-linecap="round" d="M89 173L92 177M111 173L108 177"/>
  </g>`;

// ---------- 8. Rồng: the ngã tone as a dragon chasing its pearl, like the bridge in Đà Nẵng ----------
const SPINE = [[12, 126, 1.5], [22, 98, 8], [46, 80, 13], [72, 92, 17], [92, 122, 19], [116, 142, 19], [142, 132, 18], [154, 104, 16], [148, 76, 14], [152, 56, 13]];
const along = (t) => { // Catmull-Rom through SPINE: point, half-width and direction
  const i = Math.min(SPINE.length - 2, Math.floor(t)), u = t - i;
  const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((k) => SPINE[Math.max(0, Math.min(SPINE.length - 1, k))]);
  const at = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3);
  const slope = (k) => 0.5 * (c[k] - a[k] + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u);
  const dx = slope(0), dy = slope(1), len = Math.hypot(dx, dy) || 1;
  return { x: at(0), y: at(1), w: at(2) * 0.62, nx: dy / len, ny: -dx / len, tx: dx / len, ty: dy / len };
};
const off = (t, k, fwd = 0) => { const p = along(t); return `${n1(p.x + p.nx * p.w * k + p.tx * fwd)} ${n1(p.y + p.ny * p.w * k + p.ty * fwd)}`; };
const LAST = SPINE.length - 1;
const body = `M${off(0, 1)}${times(60, (i) => `L${off(((i + 1) / 60) * LAST, 1)}`)}${times(61, (i) => `L${off(((60 - i) / 60) * LAST, -1)}`)}Z`;
const fins = times(17, (i) => { const t = 0.9 + i * 0.43; return `M${off(t - 0.17, 0.8)}L${off(t - 0.1, 1.75, -3)}L${off(t + 0.17, 0.8)}Z`; });
const scales = times(13, (i) => { const t = 1.3 + i * 0.5; return `M${off(t, -0.45)}Q${off(t + 0.24, 0.05)} ${off(t, 0.5)}`; });
const rong = `
  <g class="a-slither" ${after(0.05)}>
    <path fill="var(--l-gold)" d="${fins}"/>
    <path fill="var(--l-gold)" d="M150 40C140 36 126 26 122 10C134 20 150 24 162 34ZM144 52C132 52 118 46 110 34C124 40 138 40 150 44ZM142 64C132 68 120 66 110 58C122 58 134 54 146 52Z"/>
    <path fill="var(--l-red)" d="${body}"/>
    <path fill="none" stroke="var(--l-paper)" stroke-width="2.600" stroke-linecap="round" d="${scales}"/>
    <path fill="var(--l-red)" d="M139 64C134 46 144 31 160 30C168 29 173 33 179 36C184 33 191 35 193 41C195 47 191 51 185 51C179 52 174 53 169 56C176 60 183 61 189 59C188 67 179 73 168 72C160 80 144 78 139 64Z"/>
    <path fill="none" stroke="var(--l-red)" stroke-width="3.500" stroke-linecap="round" d="M188 38C194 30 192 20 183 18M166 71C166 80 172 84 178 82"/>
    <circle cx="163" cy="43" r="4" fill="var(--l-paper)"/>
  </g>
  <circle class="a-pop" ${after(0.8)} cx="186" cy="92" r="10" fill="var(--l-gold)"/>
  <path class="a-draw" ${after(0.6)} pathLength="1" fill="none" stroke="var(--l-jade)" stroke-width="7" stroke-linecap="round" d="M28 172C40 160 54 164 66 171S92 180 104 169S130 164 142 171S164 178 174 168"/>`;

// ---------- 9. Vịnh: a red sail between the peaks of Hạ Long ----------
const vinh = `
  <clipPath id="vinh-round"><circle cx="100" cy="100" r="90"/></clipPath>
  <g class="a-pop"><g clip-path="url(#vinh-round)">
    <path fill="#f3d9a6" d="M0 0H200V200H0Z"/>
    <circle class="a-rise" ${after(0.35)} cx="126" cy="66" r="25" fill="#d4492f"/>
    <path class="a-rise" ${after(0.25)} fill="#a9c3ad" d="M0 140V96C8 78 16 74 24 84C32 60 46 52 56 80C64 96 70 104 76 116L84 104C92 82 104 84 110 104L120 118C132 78 148 66 160 90C168 70 182 66 200 84V140Z"/>
    <path class="a-rise" ${after(0.4)} fill="#4c8a77" d="M0 146V74C12 50 30 44 40 70C48 86 50 112 62 146ZM200 146V70C190 58 178 62 170 82C162 98 152 116 146 146Z"/>
    <path fill="#1d5a50" d="M0 142H200V200H0Z"/>
    <g fill="none" stroke="#8fc0ae" stroke-width="4" stroke-linecap="round">
      <path class="a-draw" ${after(0.6)} pathLength="1" d="M34 160C42 153 50 155 58 159S74 164 82 157"/><path class="a-draw" ${after(0.7)} pathLength="1" d="M112 168C120 161 128 163 136 167S152 172 160 165"/>
    </g>
    <g class="a-sail" ${after(0.5)}>
      <path fill="#8d231b" d="M97 134V72C80 88 72 108 70 134Z"/><path fill="#c23a2a" d="M101 134V56C124 78 134 104 134 134Z"/>
      <path fill="none" stroke="#f3d9a6" stroke-width="2.500" d="M101 82L122 88M101 104L131 110M97 92L80 97M97 112L73 116"/>
      <path fill="#3a2419" d="M58 137H146C142 150 134 155 124 155H80C70 155 62 150 58 137Z"/>
    </g>
  </g></g>`;

// ---------- 10. Quạt: a paper fan with a fold for each tone ----------
const FOLDS = [['#17574b', '#1f6d5e'], ['#3b8a76', '#4a9c87'], ['#d39a35', '#e0ab4a'], ['#d3722f', '#e08443'], ['#bd3b2c', '#cc4d3b'], ['#84241f', '#972f28']];
const wedge = (a, b, r0, r1, fill) => `<path fill="${fill}" d="M${polar(100, 158, r0, a)}L${polar(100, 158, r1, a)}A${r1} ${r1} 0 0 1 ${polar(100, 158, r1, b)}L${polar(100, 158, r0, b)}A${r0} ${r0} 0 0 0 ${polar(100, 158, r0, a)}Z"/>`;
const quat = `
  ${times(7, (i) => { const [x, y] = polar(100, 158, 46, -75 + i * 25); return `<path class="a-fan" style="--a:${75 - i * 25}deg" stroke="var(--l-ink)" stroke-width="4" stroke-linecap="round" d="M100 158L${x} ${y}"/>`; })}
  ${times(6, (i) => { const a = -75 + i * 25; const [x, y] = polar(100, 158, 75, a + 12.5); return `<g class="a-fan" style="--a:${-a - 12.5}deg">${wedge(a, a + 12.7, 42, 104, FOLDS[i][0])}${wedge(a + 12.5, a + 25.2, 42, 104, FOLDS[i][1])}
    <g transform="translate(${x} ${y}) scale(1.35)" fill="none" stroke="#fff6e4" stroke-width="4.300" stroke-linecap="round" stroke-linejoin="round">${MARKS[i]}</g></g>`; })}
  <circle cx="100" cy="158" r="8" fill="var(--l-red)"/>
  <path class="a-draw" ${after(0.8)} pathLength="1" fill="none" stroke="var(--l-red)" stroke-width="4.500" stroke-linecap="round" d="M100 164C98 174 106 178 101 190"/>`;

// tile: the colours it wears as an app icon
const dark = { ink: '#f6ecd8', paper: '#16302c', red: '#ee7058', jade: '#8fd0bb', gold: '#eab14e' };
const light = { ink: '#22282a', paper: '#f7efdf', red: '#b5352a', jade: '#1d6457', gold: '#d39a35' };
export const LOGOS = [
  { id: 'thanh', name: 'Hai thanh', art: thanh, tile: { ...light, bg: '#f7efdf' } },
  { id: 'non', name: 'Nón lá', art: non, tile: { ...dark, bg: '#174f45', paper: '#174f45', jade: '#f6ecd8' } },
  { id: 'pho', name: 'Phở', art: pho, tile: { ...light, bg: '#f7e6c4' } },
  { id: 'sen', name: 'Sen', art: sen, tile: { ...dark, bg: '#123b38', paper: '#123b38' } },
  { id: 'trong', name: 'Trống đồng', art: trong, tile: { ...dark, bg: '#17302d', paper: '#17302d', bronze: '#d9a648' } },
  { id: 'den', name: 'Đèn lồng', art: den, tile: { ...dark, bg: '#1b2440' } },
  { id: 'trau', name: 'Con trâu', art: trau, tile: { ...light, bg: '#e2b04a', paper: '#e2b04a' } },
  { id: 'rong', name: 'Rồng', art: rong, tile: { ...dark, bg: '#8f241c', paper: '#8f241c', red: '#f3c25a' } },
  { id: 'vinh', name: 'Vịnh', art: vinh, tile: { ...light, bg: '#f7efdf' } },
  { id: 'quat', name: 'Quạt', art: quat, tile: { ...light, bg: '#f7efdf' } },
];

export function getLogo() {
  let id = null;
  try { id = localStorage.getItem(PICK); } catch { /* storage blocked */ }
  return Math.max(0, LOGOS.findIndex((l) => l.id === id));
}
export function setLogo(i) {
  try { localStorage.setItem(PICK, LOGOS[i].id); } catch { /* storage blocked */ }
}

const node = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

// The logo on its own, for paper.
export const logoMark = (logo) => node(`<svg class="logo-art" viewBox="0 0 200 200" aria-hidden="true">${logo.art}</svg>`);

// The logo as an app icon.
export function logoTile(logo) {
  const vars = Object.entries(logo.tile).map(([k, v]) => `--l-${k}:${v}`).join(';');
  return node(`<span class="logo-tile" style="${vars}"><svg viewBox="-18 -18 236 236" aria-hidden="true">${logo.art}</svg></span>`);
}

// "ViệtNow" in the logo's own lettering, with the marks as parts of their own.
export function wordmark(logo) {
  const w = WORDMARKS[logo.id];
  return node(`<svg class="wordmark" viewBox="${w.box}" role="img" aria-label="ViệtNow"><path class="wordmark-letters" d="${w.letters}"/>${w.marks.map((d, i) => `<path class="wordmark-mark" style="--i:${i}" d="${d}"/>`).join('')}</svg>`);
}

// The browser tab's icon. It's a picture on its own, so the colours have to be written in.
export function favicon(logo) {
  const art = logo.art.replace(/var\(--l-(\w+)\)/g, (_, k) => logo.tile[k]).replace(/ (class|style|pathLength)="[^"]*"/g, '');
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 240 240"><rect x="-20" y="-20" width="240" height="240" rx="54" fill="${logo.tile.bg}"/>${art}</svg>`)}`;
}

/* =====================================================================
   2) TIỆN ÍCH
   ===================================================================== */
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fill = s => String(s).normalize('NFC').replaceAll('{friendName}', GIFT_CONFIG.friendName);
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
/* Số ngẫu nhiên có hạt giống: khung cảnh giữ nguyên khi vẽ lại */
function seeded(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
let toastTimer;
function toast(msg, ms = 3200) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms); }

/* =====================================================================
   3) MÔ HÌNH BÓ HOA 3D – mọi mặt hoa/giấy đều tính bằng công thức, lấy mẫu thành điểm
   ===================================================================== */
const T_ZOOM = 7.2, T_CARD = 11.2, FLIGHT = .95;     // mốc thời gian (giây)
const GOLDEN = 2.39996;
let P = null, STEP = .021;                           // đám mây điểm & khoảng cách lấy mẫu

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t*t*(3 - 2*t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const add3 = (a, b, k = 1) => [a[0] + b[0]*k, a[1] + b[1]*k, a[2] + b[2]*k];
const norm = v => { const l = Math.hypot(...v) || 1; return [v[0]/l, v[1]/l, v[2]/l]; };
const cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];
const LIGHT = norm([-.45, .7, .75]);
let rnd = seeded(1224);

function addPoint(p, col, shade, born) {
  P.pos.push(p[0], p[1], p[2]);
  P.col.push(clamp(col[0]*shade, 0, 255), clamp(col[1]*shade, 0, 255), clamp(col[2]*shade, 0, 255));
  P.born.push(born); P.rx.push(rnd() - .5); P.ry.push(rnd() - .5);
}
/* Lấy mẫu một mặt cong f(s,u) với s∈[0,1], u∈[-1,1]; tô bóng theo pháp tuyến */
function surface(f, color, lenS, lenU, born) {
  const ns = Math.max(3, Math.ceil(lenS / STEP)), nu = Math.max(3, Math.ceil(lenU / STEP));
  for (let i = 0; i <= ns; i++) for (let j = 0; j <= nu; j++) {
    const s = i / ns, u = j / nu * 2 - 1, p = f(s, u), a = f(s + .01, u), b = f(s, u + .02);
    const n = norm(cross(add3(a, p, -1), add3(b, p, -1)));
    const shade = .56 + .56 * Math.abs(n[0]*LIGHT[0] + n[1]*LIGHT[1] + n[2]*LIGHT[2]) + (rnd() - .5) * .09;
    addPoint(p, color(s, u), shade, born(s, u));
  }
}
function ball(c, r, color, born) {
  const n = Math.ceil(12 * r * r / (STEP * STEP));
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, q = Math.sqrt(1 - y*y), a = i * GOLDEN, d = [Math.cos(a)*q, y, Math.sin(a)*q];
    addPoint(add3(c, d, r), color, .7 + .45 * Math.max(0, d[0]*LIGHT[0] + d[1]*LIGHT[1] + d[2]*LIGHT[2]), born);
  }
}
/* Hệ trục của một bông hoa: a = hướng nhìn, u, v vuông góc */
function frameOf(axis, spin) {
  const a = norm(axis), u0 = norm(cross(Math.abs(a[1]) > .9 ? [1,0,0] : [0,1,0], a)), v0 = cross(a, u0);
  const u = add3([u0[0]*Math.cos(spin), u0[1]*Math.cos(spin), u0[2]*Math.cos(spin)], v0, Math.sin(spin));
  return { a, u, v: cross(a, u) };
}
const local = (o, F, r, angle, h) => add3(add3(add3(o, F.u, Math.cos(angle)*r), F.v, Math.sin(angle)*r), F.a, h);

function buildPaper() {                       // phễu giấy gói: 2 lớp, 5 góc nhọn, có nếp gấp
  [[5, 0, 0, 1], [6, .75, .06, .94]].forEach(([corners, turn, gap, tall], layer) => {
    surface((s, u) => {
      const a = u * Math.PI, wedge = Math.abs(((a / TAU * corners + turn) % 1 + 1) % 1 * 2 - 1);
      const q = s * (.78 + .22 * Math.pow(wedge, 1.2)) * tall;
      const r = (lerp(.15, 1.3, Math.pow(q, .88)) + gap * smooth(.2, .8, q)) * (1 + .035 * Math.sin(a*corners*3 + 1.4*layer) * q);
      return [Math.sin(a) * r, lerp(-1.12, .7, q), Math.cos(a) * r * .82];
    }, (s, u) => {
      const fold = Math.sin(u * Math.PI * corners * 3 + layer * 2);
      const c = mix([158, 78, 100], [226, 156, 172], clamp(.52 + .18*fold + .35*s));
      return mix(c, [255, 232, 238], .85 * smooth(.955, 1, s));
    }, 2.0, TAU * .9, (s) => 1.5 + s * 1.5 + layer * .15 + rnd() * .3);
  });
  surface((s, u) => { const a = u*Math.PI, r = lerp(.15, .5, Math.pow(s, .8)) * (1 + .1*s*Math.sin(a*9)); return [Math.sin(a)*r, -1.12 - s*.52, Math.cos(a)*r*.82]; },
    (s, u) => mix([160, 72, 98], [228, 140, 160], clamp(.5 + .4*Math.sin(u*28)*s + .2*s)), .6, 2.4, s => .8 + s*.4 + rnd()*.4);
}
function buildRibbon() {                      // dải nơ trắng kem
  const born = () => 5.9 + rnd() * .5, white = s => mix([205, 186, 190], [255, 246, 244], .4 + .6*Math.sin(s*3));
  [-1, 1].forEach(k => {
    surface((s, u) => { const a = s*TAU; return [k*(.04 + .2*(1 - Math.cos(a))), -1.1 + .12*Math.sin(a) + u*.055*Math.sin(s*Math.PI), .36 + .1*Math.sin(s*Math.PI)]; }, white, .9, .11, born);
    surface((s, u) => [k*(.04 + .24*s + .03*Math.sin(s*9)) + u*.055, -1.12 - .42*s, .38 + .12*s], white, .5, .11, born);
  });
  ball([0, -1.1, .4], .075, [244, 228, 228], 5.9);
}
function buildLily(center, axis, spin, size, start) {      // hoa ly hồng viền trắng, có đốm
  const F = frameOf(axis, spin);
  for (let k = 0; k < 6; k++) {
    const angle = k * TAU / 6, len = size * (k % 2 ? 1 : .9), wide = size * (k % 2 ? .3 : .23);
    surface((s, u) => {
      const lean = .62 + 1.05 * s * s, r = len * s * Math.sin(lean), h = len * s * Math.cos(lean) + .09*u*u*s + (k % 2) * .012;
      const w = u * wide * Math.pow(Math.sin(Math.PI * Math.pow(s, .75) * .96 + .04), .9);
      return add3(add3(local(center, F, r, angle, h), F.u, -Math.sin(angle)*w), F.v, Math.cos(angle)*w);
    }, (s, u) => {
      let c = mix([150, 22, 72], [233, 92, 142], smooth(.05, .75, s));
      c = mix(c, [255, 226, 236], smooth(.5, .92, Math.abs(u)) + smooth(.85, 1, s) * .6);
      if (Math.abs(u) < .09 && s < .7) c = mix([190, 200, 110], c, smooth(.1, .65, s));
      if (s > .15 && s < .62 && Math.abs(u) < .55 && rnd() < .055) c = [105, 10, 48];
      return c;
    }, len * 1.15, wide * 2, s => start + s * .5 + rnd() * .2);
  }
  for (let k = 0; k < 6; k++) {               // nhị hoa
    const angle = k * TAU / 6 + .5, tip = local(center, F, size*.34, angle, size*.55);
    for (let s = 0; s <= 1; s += STEP / size) addPoint(local(center, F, size*.34*s*s, angle, size*.55*s), [214, 225, 160], 1, start + .6 + s*.2);
    for (let i = -2; i <= 2; i++) ball(add3(tip, F.u, i*.014), size*.035, [214, 98, 30], start + .8);
  }
}
function buildRose(center, axis, spin, size, light, dark, start) {   // 15 cánh xếp xoắn theo góc vàng
  const F = frameOf(axis, spin), petals = 15;
  for (let k = 0; k < petals; k++) {
    const q = k / (petals - 1), reach = size * (.75 + .3*q), span = 2.5 - .9*q;
    const lean = .08 + 1.25 * Math.pow(q, 1.2), born = start + q*.45;
    surface((s, u) => {
      const curl = .5 * q * smooth(.6, 1, s), edge = 1 - .22 * Math.pow(Math.abs(u), 2.6);
      const r = size*.05 + size*.3*q + reach*s*edge*Math.sin(lean)*.7 + size*.12*curl;
      const h = size*.34 - size*.3*q + reach*s*edge*Math.cos(lean)*.62 - size*.08*curl;
      return local(center, F, r, GOLDEN*k + u*span/2, h);
    }, (s) => mix(dark, light, smooth(.55, 1, s) * .85 + q * .15), reach, reach * .9 * (.3 + q), s => born + s*.12 + rnd()*.15);
  }
}
function buildLeaf(base, dir, size, start) {
  const F = frameOf(dir, 0);
  surface((s, u) => add3(add3(add3(base, F.a, s*size), F.u, u * size*.24 * Math.sin(Math.PI*Math.pow(s, .8))), F.v, .06*u*u - .12*s*s*size),
    (s, u) => mix(mix([24, 62, 40], [96, 132, 78], s), [160, 186, 120], Math.abs(u) < .08 ? .7 : 0), size, size * .5, s => start + s*.3 + rnd()*.3);
}

function buildBouquet() {
  STEP = (W < 700 ? .027 : .022) / Math.max(.8, quality);
  rnd = seeded(1224);
  P = { pos: [], col: [], born: [], rx: [], ry: [] };
  buildPaper(); buildRibbon();
  const dome = [0, .5, 0], at = (yaw, pitch, r) => {   // vị trí trên vòm hoa
    const d = [Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), Math.cos(yaw)*Math.cos(pitch)];
    return [add3(dome, [d[0], d[1]*.8, d[2]*.82], r), d];
  };
  // khối lá tối bên trong để không nhìn xuyên qua bó hoa
  surface((s, u) => { const a = u*Math.PI, y = s*Math.PI/2; return [Math.sin(a)*Math.cos(y)*.82, .48 + Math.sin(y)*.55, Math.cos(a)*Math.cos(y)*.66]; },
    () => mix([30, 46, 32], [92, 44, 56], rnd()), 1.3, 5, () => 3 + rnd() * .8);
  for (let i = 0; i < 26; i++) { const [p, d] = at(i * GOLDEN, .05 + (i % 7) * .16, .72); buildLeaf(p, add3(d, [0, rnd() - .3, 0], .6), .42, 3.1 + rnd()*.8); }
  const rose = [[[244, 170, 186], [126, 36, 66]], [[238, 216, 182], [150, 104, 84]], [[224, 120, 140], [104, 20, 48]]];
  [[0,1.35],[-1.0,.95],[1.05,.98],[2.6,.8],[-2.5,.82],[-.55,.55],[.7,.5],[-1.35,.28],[1.4,.25],[0,.05],[-.75,.0],[.8,.02],[3.14,.35],[1.9,.45],[-1.9,.4],[.05,.78]]
    .forEach(([yaw, pitch], i) => { const [p, d] = at(yaw, pitch, .94); buildRose(p, add3(d, [0, .1, .45]), i, .31, ...rose[i % 3], 3.5 + i*.11); });
  [[-.08,.36,.5],[-.82,.72,.42],[.85,.74,.42],[.2,1.08,.4],[-1.3,.08,.37],[1.25,.12,.39],[-2.2,.9,.38],[2.2,1.0,.38]]
    .forEach(([yaw, pitch, size], i) => { const [p, d] = at(yaw, pitch, .96); buildLily(p, add3(d, [0, .05, .3]), i*.7, size, 4.3 + i*.19); });
  for (let i = 0; i < 170; i++) { const [p] = at(rnd()*TAU, rnd()*1.35, .9 + rnd()*.14); ball(p, .014 + rnd()*.008, [245, 236, 228], 5.4 + rnd()*.6); }
  P.n = P.born.length;
  for (const k of ['pos', 'col', 'born', 'rx', 'ry']) P[k] = Float32Array.from(P[k]);
}

/* =====================================================================
   4) KẾT XUẤT "PIXEL NỔI" CÓ Z-BUFFER, BƯỚM XANH & BỤI SÁNG
   ===================================================================== */
const canvas = $('sky'), ctx = canvas.getContext('2d', { alpha: false });
let W = 0, H = 0, DPR = 1, CELL = 3, quality = 1, slow = 0, last = 0, lastT = 0;
let phase = 'idle', clock = 0, opened = false, dust = [], snow = [], screen;
const pose = { x: 0, y: 0, u: 100, a: 1 }, fly = { x: 0, y: 0, a: 0 }, pointer = { x: 0, y: 0 };

/* Một "màn hình lưới": ảnh điểm ảnh nhỏ + z-buffer + lớp vân hạt nổi */
function makeGrid(w, h, cell, scale) {
  const gw = Math.ceil(w / cell), gh = Math.ceil(h / cell);
  const small = makeCanvas(gw, gh), sg = small.getContext('2d'), img = sg.createImageData(gw, gh);
  const big = makeCanvas(w * scale, h * scale), bg = big.getContext('2d');
  const tile = makeCanvas(Math.max(3, Math.round(cell * scale)), Math.max(3, Math.round(cell * scale))), tg = tile.getContext('2d'), n = tile.width;
  tg.fillStyle = 'rgba(0,0,0,.36)'; tg.fillRect(0, n - 1, n, 1); tg.fillRect(n - 1, 0, 1, n);
  tg.fillStyle = 'rgba(255,255,255,.2)'; tg.beginPath(); tg.arc(n*.36, n*.36, n*.24, 0, TAU); tg.fill();
  return { gw, gh, cell, w, h, small, sg, img, big, bg, buf: new Uint32Array(img.data.buffer), z: new Float32Array(gw * gh), pattern: bg.createPattern(tile, 'repeat') };
}
function splat(G, x, y, z, color, size) {
  x = x | 0; y = y | 0;
  for (let j = y; j < y + size; j++) {
    if (j < 0 || j >= G.gh) continue;
    for (let i = x; i < x + size; i++) {
      if (i < 0 || i >= G.gw) continue;
      const k = j * G.gw + i;
      if (z >= G.z[k]) { G.z[k] = z; G.buf[k] = color; }
    }
  }
}
const rgba = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;

/* Quỹ đạo bướm (hàm theo thời gian nên bỏ qua/xoay máy vẫn đúng) – toạ độ theo đơn vị bó hoa */
function butterflyAt(t) {
  if (t < 1) { const e = smooth(0, 1, t); return [lerp(-2.6, -.3, e), lerp(.6, -1.0, e)]; }
  if (t < T_ZOOM) { const k = t - 1; return [Math.sin(k*1.5 - .2) * 1.45, lerp(-1.0, 1.0, smooth(0, 5, k)) + Math.sin(k*2.7) * .35]; }
  return [.75 + Math.sin(t*.9)*.35, 1.45 + Math.sin(t*1.7)*.12];
}
/* Chiếu bó hoa lên lưới. view: {x,y (px), u (px/đơn vị), yaw, pitch, clock, fx, fy (điểm nhìn khi zoom)} */
function renderBouquet(G, v) {
  G.buf.fill(0); G.z.fill(-1e9);
  const U = v.u / G.cell, cx = v.x / G.cell, cy = v.y / G.cell;
  const cyw = Math.cos(v.yaw), syw = Math.sin(v.yaw), cp = Math.cos(v.pitch), sp = Math.sin(v.pitch);
  const size = Math.max(2, Math.ceil(STEP * U * 1.35)), t = v.clock;
  const { pos, col, born, rx, ry, n } = P;
  for (let i = 0; i < n; i++) {
    const age = t - born[i];
    if (age < 0) continue;
    const x = pos[i*3], y = pos[i*3+1], z = pos[i*3+2];
    const X = x*cyw + z*syw, Z0 = z*cyw - x*syw, Y = y*cp - Z0*sp, Z = Z0*cp + y*sp;
    const f = 7 / (7 - Z);
    let sx = cx + (X*f - v.fx) * U, sy = cy - (Y*f - v.fy) * U, r = col[i*3], g = col[i*3+1], b = col[i*3+2], s = size, depth = Z;
    if (age < FLIGHT) {                          // hạt còn đang bay từ bướm tới vị trí
      const p = age / FLIGHT, e = 1 - (1 - p)*(1 - p)*(1 - p), from = butterflyAt(born[i]), swirl = Math.sin(Math.PI*p);
      const ox = cx + (from[0] - v.fx + rx[i]*.5) * U, oy = cy - (from[1] - v.fy + ry[i]*.5) * U;
      sx = ox + (sx - ox)*e + swirl*ry[i]*U*.6; sy = oy + (sy - oy)*e - swirl*rx[i]*U*.6;
      const w = 1 - e; r += (255 - r)*w; g += (240 - g)*w; b += (250 - b)*w;
      s = p < .6 ? 1 : size; depth = p < .7 ? 3 : Z;
    }
    splat(G, sx, sy, depth, rgba(r|0, g|0, b|0), s);
  }
}
/* Viền tối nơi chênh độ sâu → nổi khối rõ hơn, rồi phủ vân hạt */
function present(G) {
  const { gw, gh, z, buf } = G;
  for (let y = 1; y < gh - 1; y++) for (let x = 1, k = y*gw + 1; x < gw - 1; x++, k++) {
    if (!buf[k]) continue;
    const d = Math.max(z[k - 1], z[k - gw]) - z[k];
    if (d > .11) { const c = buf[k]; buf[k] = (255 << 24 | ((c >>> 1) & 0x7f7f7f) + ((c >>> 3) & 0x1f1f1f)) >>> 0; }
  }
  G.sg.putImageData(G.img, 0, 0);
  const g = G.bg;
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, G.big.width, G.big.height);
  g.imageSmoothingEnabled = false; g.drawImage(G.small, 0, 0, gw * G.cell * G.big.width / G.w, gh * G.cell * G.big.height / G.h);
  g.globalCompositeOperation = 'source-atop'; g.fillStyle = G.pattern; g.fillRect(0, 0, G.big.width, G.big.height);
}

/* Bướm xanh: cánh là đám điểm ảnh, vỗ cánh theo thời gian */
const WING = (() => {
  const pts = [], r = seeded(7);
  for (let x = .02; x <= 1; x += .045) for (let y = -.95; y <= .85; y += .06) {
    const upper = ((x - .52)/.5)**2 + ((y + .38 + (x - .5)*.35)/.42)**2, lower = ((x - .36)/.36)**2 + ((y - .36 - x*.25)/.38)**2, d = Math.min(upper, lower);
    if (d > 1) continue;
    let c = d > .72 ? [8, 14, 36] : [Math.round(20 + 60*(1 - d)), Math.round(110 + 110*(1 - d)), 255];
    if (d > .8 && r() < .2) c = [235, 248, 255];
    pts.push([x, y, c]);
  }
  return pts;
})();
function splatButterfly(G, x, y, s, angle, t, speed) {
  const flap = .25 + .75 * Math.abs(Math.sin(t * speed)), ca = Math.cos(angle), sa = Math.sin(angle);
  const px = s / G.cell, size = Math.max(1, Math.ceil(px * .06));
  const put = (lx, ly, c) => splat(G, x/G.cell + (lx*ca - ly*sa)*px, y/G.cell + (lx*sa + ly*ca)*px, 20, c, size);
  for (const [wx, wy, c] of WING) { const col = rgba(...c); put(wx*flap, wy, col); put(-wx*flap, wy, col); }
  for (let ly = -.45; ly <= .5; ly += .05) put(0, ly, rgba(20, 24, 40));
}

function sparkle(x, y, n, speed = .6) {
  const max = W < 700 ? 260 : 520;
  for (let i = 0; i < n && dust.length < max; i++) dust.push({ x: x + rand(-10, 10), y: y + rand(-10, 10), vx: rand(-speed, speed) - .25, vy: rand(-speed, speed) + .15, life: 1, r: rand(1, 2.6) });
}
function meteor(x, y) { sparkle(x, y, 60, 2.6); }
function glow(color) { const c = makeCanvas(32, 32), g = c.getContext('2d'), gr = g.createRadialGradient(16,16,0,16,16,16); gr.addColorStop(0, color); gr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0,0,32,32); return c; }
const BLUE = glow('rgba(50,140,255,.55)'), WHITE = glow('rgba(225,235,255,.9)');

const codeHeight = () => 0;
function targetPose() {
  const fit = (w, h) => Math.min(w / 2.9, h / 3.5);          // bó hoa rộng ~2,8 và cao ~3,3 đơn vị
  const card = opened && $('card').classList.contains('show');
  if (!card) { const free = H - codeHeight() - (phase === 'card' ? 60 : 40); return { x: W/2, y: 36 + free*.5, u: fit(W*.98, free), a: 1 }; }
  if (W >= 900) return { x: W*.23, y: H*.49, u: fit(W*.43, H*.88), a: 1 };
  return { x: W/2, y: H*.42, u: fit(W*1.08, H*.8), a: .28 };    // màn hẹp: bó hoa làm nền mờ
}
function viewFor(x, y, u, t, time) {
  // zoom cận cảnh vào đoá ly chính rồi lùi ra, giống video mẫu
  const zoom = phase === 'build' ? smooth(T_ZOOM, T_ZOOM + 1.3, time) - smooth(T_CARD - 1.5, T_CARD - .2, time) : 0;
  return { x, y, u: u * (1 + .95*zoom), clock: time, fx: -.08*zoom, fy: (.62*zoom) - .05,
    yaw: (REDUCED ? 0 : Math.sin(t*.55) * .24 + pointer.x*.3), pitch: .26 + (REDUCED ? 0 : pointer.y*.12) };
}

function resize(force) {
  const w = innerWidth, h = innerHeight, changed = w !== W || h !== H;
  const rebuild = force || Math.abs(w - W) > 200;
  W = w; H = h; DPR = Math.min(devicePixelRatio || 1, W < 700 ? 1.75 : 2);
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  CELL = clamp(Math.min(W, H) / (W < 700 ? 165 : 270), 2.2, 4.2) / quality;
  if (changed || force) screen = makeGrid(W, H, CELL, DPR);
  snow = Array.from({ length: Math.round(Math.min(45, W*H / 28000) * (REDUCED ? .3 : 1)) }, () => ({ x: rand(0, W), y: rand(0, H), r: rand(2, 6), v: rand(.3, .9), p: rand(0, TAU) }));
  if (rebuild) { buildBouquet(); Object.assign(pose, targetPose()); }
}

let skipFrame = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (phase === 'card' && (skipFrame = !skipFrame)) return;      // màn thiệp chỉ cần ~30 khung/giây
  const raw = last ? now - last : 16.7; last = now;
  const dt = Math.min(raw / 16.667, 3), t = lastT = now / 1000;
  if (phase === 'build') {
    slow = raw > 34 && raw < 200 ? slow + 1 : Math.max(0, slow - 1);     // máy yếu → lưới thưa hơn
    if (slow > 45 && quality > .7) { quality -= .15; slow = 0; CELL /= .85; screen = makeGrid(W, H, CELL, DPR); }
    clock += Math.min(raw, 100) / 1000;
    updateCode();
    if (clock >= T_CARD) showCard();
  }
  const goal = targetPose(), k = 1 - Math.pow(.92, dt);
  for (const p in pose) pose[p] += (goal[p] - pose[p]) * k;

  ctx.fillStyle = '#020204'; ctx.fillRect(0, 0, W, H);
  const view = viewFor(pose.x, pose.y, pose.u, t, phase === 'idle' ? 0 : clock);

  // vị trí bướm trên màn hình
  let bx, by;
  if (phase === 'idle') { bx = W/2 + Math.sin(t*.9)*34; by = H*.33 + Math.sin(t*1.8)*16; }
  else { const b = butterflyAt(clock); bx = clamp(pose.x + b[0]*pose.u, 30, W - 30); by = clamp(pose.y - b[1]*pose.u, 40, H - 40); }
  if (!fly.x) { fly.x = bx; fly.y = by; }
  const ox = fly.x, oy = fly.y, f = 1 - Math.pow(.85, dt);
  fly.x += (bx - fly.x) * f; fly.y += (by - fly.y) * f;
  const moving = Math.hypot(fly.x - ox, fly.y - oy);
  fly.a += (clamp((fly.x - ox) * .18, -.7, .7) - fly.a) * .1 * dt;
  const wingSize = clamp(pose.u * (phase === 'idle' ? .42 : .27), 22, 90);

  if (phase === 'idle') { screen.buf.fill(0); screen.z.fill(-1e9); }
  else renderBouquet(screen, view);
  if (phase !== 'card' || !$('card').classList.contains('show')) splatButterfly(screen, fly.x, fly.y, wingSize, fly.a, t, moving > 1 ? 14 : 6);
  present(screen);

  ctx.globalAlpha = .8; ctx.drawImage(BLUE, fly.x - wingSize*1.8, fly.y - wingSize*1.8, wingSize*3.6, wingSize*3.6);
  ctx.globalAlpha = pose.a; ctx.drawImage(screen.big, 0, 0, W, H);

  if ((moving > .6 || phase === 'idle') && !REDUCED && !(opened && W < 900)) sparkle(fly.x, fly.y, phase === 'build' && clock < T_ZOOM ? 7 : 1);
  ctx.fillStyle = '#e8f2ff';
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i]; d.x += d.vx*dt; d.y += d.vy*dt; d.life -= .012*dt;
    if (d.life <= 0) { dust[i] = dust[dust.length - 1]; dust.pop(); continue; }
    ctx.globalAlpha = d.life * .85; ctx.fillRect(d.x, d.y, d.r, d.r);
  }
  if (opened) snow.forEach(s => {
    s.y += s.v*dt*2; s.x += Math.sin(t + s.p)*.5*dt; if (s.y > H + 6) { s.y = -6; s.x = rand(0, W); }
    ctx.globalAlpha = .4; ctx.drawImage(WHITE, s.x - s.r, s.y - s.r, s.r*2, s.r*2);
  });
  ctx.globalAlpha = 1;
}
addEventListener('pointermove', e => { pointer.x = e.clientX / W - .5; pointer.y = e.clientY / H - .5; });
canvas.addEventListener('pointerdown', e => { if (phase !== 'idle') sparkle(e.clientX, e.clientY, 40, 2.2); });

/* =====================================================================
   5) DẢI CODE: gõ chính mã nguồn dựng hoa của trang này, khớp với tiến độ
   ===================================================================== */
const CODE_STAGES = [[0, 1.5, buildPaper], [1.5, 3.4, buildLeaf], [3.4, 4.3, buildRose], [4.3, 5.9, buildLily], [5.9, T_ZOOM, buildRibbon], [T_ZOOM, T_CARD, renderBouquet]];
let CODE = '', marks = [], typedLines = -1, typedChars = -1;
function buildCode() {
  marks = CODE_STAGES.map(([from, to, fn]) => { const a = CODE.length; CODE += fn.toString() + '\n\n'; return [from, to, a, CODE.length]; });
}
function updateCode() {
  const m = marks.find(x => clock < x[1]) || marks[marks.length - 1];
  const n = Math.floor(lerp(m[2], m[3], clamp((clock - m[0]) / (m[1] - m[0]))));
  if (n === typedChars) return;
  typedChars = n;
  const lines = CODE.slice(0, n).split('\n'), box = $('code'), rows = Math.floor((box.clientHeight || 200) / 15), first = Math.max(0, lines.length - rows);
  const frag = document.createDocumentFragment();
  lines.slice(first).forEach((text, i) => {
    const last = i === lines.length - first - 1;
    const line = el('div', { className: 'ln' + (last ? ' on' : '') }, el('i', { textContent: first + i + 1 }));
    text.split(/(\/\/.*$|'[^']*'|\b(?:const|let|for|if|function|return)\b|\b\d*\.?\d+\b)/).forEach(tok => {
      const cls = /^\/\//.test(tok) ? 'c' : /^'/.test(tok) ? 's' : /^(const|let|for|if|function|return)$/.test(tok) ? 'k' : /^\.?\d/.test(tok) ? 'n' : '';
      line.append(cls ? el('span', { className: cls, textContent: tok }) : tok);
    });
    if (last) line.append(el('span', { className: 'cursor' }));
    frag.append(line);
  });
  $('code-inner').replaceChildren(frag);
}
function showCode() {
  $('code').classList.toggle('off', phase !== 'build');
  $('code').style.height = Math.round(H * (H < 560 ? .26 : .33)) + 'px';
}

/* =====================================================================
   5b) ÂM THANH – phát file MP4 bằng thẻ <audio>
   ===================================================================== */
const music = $('music');
let musicMissing = false;
function musicFailed() {                       // thiếu file: thiệp vẫn chạy bình thường
  if (musicMissing) return;
  musicMissing = true; $('mute').textContent = '🔇'; $('volume').disabled = true;
  if (opened || phase !== 'idle') toast('Chưa có nhạc: hãy đặt file assets/music.mp4');
}
music.addEventListener('error', musicFailed);
music.src = GIFT_CONFIG.musicSrc;
function playMusic() {                         // gọi ngay trong cú chạm
  if (musicMissing) return toast('Chưa có nhạc: hãy đặt file assets/music.mp4');
  music.volume = $('volume').value / 100;
  music.play().then(syncMute).catch(e => { if (e.name === 'NotSupportedError') musicFailed(); else syncMute(); });
}
function syncMute() { $('mute').textContent = musicMissing || music.paused || music.muted || !music.volume ? '🔇' : '🔊'; }
$('mute').onclick = () => {
  if (musicMissing) return playMusic();
  if (music.paused) { music.muted = false; return playMusic(); }
  music.muted = !music.muted; syncMute();
};
$('volume').oninput = () => { music.volume = $('volume').value / 100; music.muted = false; syncMute(); };
let resumeMusic = false;
document.addEventListener('visibilitychange', () => {
  last = 0;
  if (document.hidden) { resumeMusic = !music.paused; music.pause(); }
  else if (resumeMusic) music.play().catch(syncMute);
});

/* =====================================================================
   6) THIỆP: các thẻ, hiệu ứng gõ chữ, đếm ngược
   ===================================================================== */
const photos = (GIFT_CONFIG.photos || []).filter(p => p && p.src);
let tab = 'wish', photoIndex = 0, typing = null;
if (photos.length) document.querySelector('[data-tab=album]').classList.remove('hidden');
const typed = new Set();

function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }

function typeInto(node, key, text) {
  stopTyping();
  const out = document.createTextNode(''), cursor = el('span', { className: 'cursor' });
  node.append(out, cursor);
  const done = () => { out.data = text; cursor.remove(); typed.add(key); $('signature').classList.add('on'); typing = null; };
  if (typed.has(key) || REDUCED) return done();
  $('signature').classList.remove('on');
  const chars = Array.from(text);
  let start = null, raf;
  const step = now => {
    start ??= now;
    const n = Math.floor((now - start) / 32);
    if (n >= chars.length) return done();
    out.data = chars.slice(0, n).join('');
    const p = $('panel'); if (p.scrollHeight - p.scrollTop - p.clientHeight < 60) p.scrollTop = p.scrollHeight;
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  typing = { finish: () => { cancelAnimationFrame(raf); done(); }, cancel: () => cancelAnimationFrame(raf) };
}
function stopTyping() { if (typing) { typing.cancel(); typing = null; } }

function showTab(name) {
  tab = name; stopTyping();
  document.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === name));
  const panel = $('panel'); panel.textContent = ''; panel.scrollTop = 0;
  $('signature').classList.add('on');
  $('signature').classList.toggle('hidden', name === 'album');
  if (name === 'wish') {
    const box = el('div', { className: 'note', title: 'Chạm để hiện hết' });
    box.onclick = () => typing && typing.finish();
    panel.append(box);
    typeInto(box, name, fill(GIFT_CONFIG.greeting));
  } else if (name === 'album') renderAlbum(panel);
  else renderSecret(panel);
}
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => showTab(b.dataset.tab));

function renderSecret(panel) {
  const text = () => { const d = el('div', { className: 'note', id: 'secret-text', textContent: fill(GIFT_CONFIG.secretWish) }); panel.textContent = ''; panel.append(d); $('signature').classList.add('on'); };
  if (typed.has('secret')) return text();
  $('signature').classList.remove('on');
  const env = el('button', { id: 'envelope', textContent: '💌', ariaLabel: 'Mở lời nhắn riêng' });
  env.onclick = () => { typed.add('secret'); text(); for (let i = 0; i < 3; i++) setTimeout(() => meteor(rand(W*.15, W*.85), rand(20, H*.3)), i*260); };
  panel.append(el('div', { className: 'secret' }, env, el('p', { textContent: 'Lời này chỉ dành riêng cho bạn.\nChạm vào phong thư nhé.', style: 'white-space:pre-line;margin-top:12px' })));
}

function renderAlbum(panel) {
  panel.textContent = '';
  const p = photos[photoIndex];
  const frameBox = el('div', { className: 'ph' });
  if (p) frameBox.append(el('img', { src: p.src, alt: p.caption || 'Ảnh kỷ niệm' })); else frameBox.textContent = '🤍';
  const album = el('div', { className: 'album' },
    el('figure', { className: 'polaroid' }, frameBox, el('figcaption', { textContent: p ? (p.caption || '') : 'Chỗ này dành cho tụi mình' })));
  const btn = (label, fn, cls = 'pill') => el('button', { className: cls, textContent: label, onclick: fn });
  const nav = el('div', { className: 'row' });
  if (photos.length > 1) nav.append(
    btn('‹', () => { photoIndex = (photoIndex - 1 + photos.length) % photos.length; renderAlbum(panel); }),
    el('span', { className: 'hint', textContent: `${photoIndex + 1} / ${photos.length}` }),
    btn('›', () => { photoIndex = (photoIndex + 1) % photos.length; renderAlbum(panel); }));
  album.append(nav);
  panel.append(album);
}

/* Đếm ngược tới sinh nhật và Giáng Sinh */
function parseBirth() {
  const p = GIFT_CONFIG.birthDate.split('-').map(Number);
  return p.length === 3 ? { y: p[0], m: p[1], d: p[2] } : { y: null, m: p[0], d: p[1] };
}
function untilDate(m, d, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let target = new Date(now.getFullYear(), m - 1, d);
  if (target < today) target = new Date(now.getFullYear() + 1, m - 1, d);
  return { today: +target === +today, ms: target - now, year: target.getFullYear() };
}
function countdownText(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), p = n => String(n).padStart(2, '0');
  return `${Math.floor(s/86400)} ngày ${p(Math.floor(s/3600)%24)}:${p(Math.floor(s/60)%60)}:${p(s%60)}`;
}
function updateCountdown() {
  const now = new Date(), b = parseBirth();
  const bd = untilDate(b.m, b.d, now), xm = untilDate(12, 25, now);
  const age = b.y ? bd.year - b.y : 0;
  const line1 = bd.today ? `🎉 <b>Hôm nay là sinh nhật bạn${age ? ` – tròn ${age} tuổi` : ''}!</b>`
    : `🎂 Sinh nhật${age ? ` lần thứ ${age}` : ''}: còn <b>${countdownText(bd.ms)}</b>`;
  const line2 = xm.today ? '🎄 <b>Giáng Sinh an lành!</b>' : `🎄 Giáng Sinh: còn <b>${countdownText(xm.ms)}</b>`;
  let line3 = '';
  if (b.y) line3 = `<br>✨ Thế giới đã có bạn <b>${Math.floor((now - new Date(b.y, b.m - 1, b.d)) / 864e5).toLocaleString('vi-VN')}</b> ngày`;
  // sinh nhật trùng ngày Giáng Sinh thì gộp thành một dòng
  const both = b.m === 12 && b.d === 25;
  const merged = xm.today ? `🎉 <b>Giáng Sinh an lành, chúc mừng sinh nhật${age ? ` tuổi ${age}` : ''}!</b>`
    : `🎄🎂 Giáng Sinh & sinh nhật${age ? ` lần thứ ${age}` : ''}: còn <b>${countdownText(xm.ms)}</b>`;
  $('countdown').innerHTML = `${both ? merged : `${line1}<br>${line2}`}${line3}`;
}

/* =====================================================================
   7) XUẤT ẢNH KỶ NIỆM (PNG 1080×1920)
   ===================================================================== */
function wrapLines(g, text, max) {
  const out = [];
  text.split('\n').forEach(par => {
    let line = '';
    par.split(' ').forEach(word => {
      const next = line ? line + ' ' + word : word;
      if (line && g.measureText(next).width > max) { out.push(line); line = word; } else line = next;
    });
    out.push(line);
  });
  return out;
}
const loadImage = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

async function exportImage() {
  await document.fonts.ready;
  clock = Math.max(clock, T_CARD);
  const w = 1080, h = 1920, c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#03040a'; g.fillRect(0, 0, w, h);
  const gr = g.createRadialGradient(w/2, 420, 0, w/2, 420, 800); gr.addColorStop(0, '#16214a'); gr.addColorStop(1, 'rgba(3,4,10,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const G = makeGrid(w, 900, 4.6, 1);                       // bó hoa phía trên, cùng phong cách pixel
  renderBouquet(G, { x: w/2, y: 430, u: 232, clock: T_CARD + 5, fx: 0, fy: -.05, yaw: .08, pitch: .26 });
  present(G); g.drawImage(G.big, 0, 0);

  const x = 70, y = 830, cw = w - 140, ch = 1040;
  g.fillStyle = 'rgba(16,22,48,.9)'; g.strokeStyle = 'rgba(255,216,107,.55)'; g.lineWidth = 3;
  g.beginPath(); g.roundRect ? g.roundRect(x, y, cw, ch, 40) : g.rect(x, y, cw, ch); g.fill(); g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#ffd86b';
  const title = `Gửi ${GIFT_CONFIG.friendName}`;
  let size = 84; do { g.font = `700 ${size}px 'Dancing Script', cursive`; size -= 4; } while (g.measureText(title).width > cw - 80);
  g.fillText(title, w/2, y + 115);

  let top = y + 160;
  const photo = photos[photoIndex] ? await loadImage(photos[photoIndex].src) : null;
  if (photo) {
    const s = 320;
    g.save(); g.translate(w/2, top + 195); g.rotate(-.03);
    g.fillStyle = '#fbf7ee'; g.fillRect(-s/2 - 18, -s/2 - 18, s + 36, s + 96);
    const k = Math.min(photo.width, photo.height);
    g.drawImage(photo, (photo.width - k)/2, (photo.height - k)/2, k, k, -s/2, -s/2, s, s);
    g.fillStyle = '#3a2c33'; g.font = "700 38px 'Dancing Script', cursive";
    g.fillText(photos[photoIndex].caption || '', 0, s/2 + 55, s);
    g.restore();
    top += 440;
  }
  const source = tab === 'secret' && typed.has('secret') ? GIFT_CONFIG.secretWish : GIFT_CONFIG.greeting;
  const bodyMax = y + ch - 120 - top;
  let fs = 40, lines;
  do { g.font = `500 ${fs}px 'Quicksand', sans-serif`; lines = wrapLines(g, fill(source), cw - 110); fs -= 1; } while (lines.length * (fs + 1) * 1.6 > bodyMax && fs > 16);
  g.fillStyle = '#f4f6fb'; g.textAlign = 'left';
  lines.forEach((l, i) => g.fillText(l, x + 55, top + 40 + i * (fs + 1) * 1.6));
  g.textAlign = 'right'; g.fillStyle = '#ff9a95'; g.font = "700 50px 'Dancing Script', cursive";
  g.fillText(`— Từ ${GIFT_CONFIG.senderName} ❤️`, x + cw - 50, y + ch - 45, cw - 100);

  try {
    c.toBlob(blob => {
      if (!blob) return toast('Không tạo được ảnh, bạn thử lại nhé.');
      const url = URL.createObjectURL(blob);
      $('preview-img').src = url; $('download').href = url;
      $('preview').classList.remove('hidden');
    }, 'image/png');
  } catch { toast('Không xuất được vì ảnh là file rời. Hãy chạy bằng Live Server hoặc nhúng ảnh base64.', 5000); }
}
$('save').onclick = exportImage;
$('close-preview').onclick = () => $('preview').classList.add('hidden');
$('peek').onclick = () => $('card').classList.toggle('show');

/* =====================================================================
   8) MỞ QUÀ & KHỞI ĐỘNG
   ===================================================================== */
function setSkip(label) { $('skip').textContent = label; $('skip').classList.remove('hidden'); }
function startStory() {                       // bắt đầu (hoặc xem lại) hiệu ứng dựng hoa
  opened = false; phase = 'build'; clock = 0; typedChars = -1; dust = []; fly.x = 0;
  stopTyping(); typed.clear();
  $('start').classList.add('gone'); $('card').classList.remove('show'); $('bar').classList.add('hidden');
  showCode(); updateCode(); setSkip('Mở thiệp 💌');
}
function showCard() {
  phase = 'card'; opened = true; clock = Math.max(clock, T_CARD);
  $('card').classList.add('show'); $('bar').classList.remove('hidden'); setSkip('↻ Xem lại hiệu ứng'); showCode();
  showTab('wish');
}
$('start').onclick = () => { if (phase !== 'idle') return; playMusic(); startStory(); };
$('skip').onclick = () => phase === 'build' ? showCard() : startStory();
$('start-title').textContent = `${GIFT_CONFIG.friendName} ơi, có quà nè!`;
$('title').textContent = `Gửi ${GIFT_CONFIG.friendName} 🎄🎂`;
$('signature').textContent = `— Từ ${GIFT_CONFIG.senderName} ❤️`;
document.fonts && document.fonts.load("700 40px 'Dancing Script'");
updateCountdown(); setInterval(updateCountdown, 1000);
let resizeTimer;
addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => resize(false), 150); });
buildCode();
resize(true);
requestAnimationFrame(frame);

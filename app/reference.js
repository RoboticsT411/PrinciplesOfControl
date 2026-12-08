/* Reference tab: the damping-ratio calculator for the Qube, and the
   pre-computed table for every gain pair in the Part 2 experiment. */

const A = 307.0, B = 13.0;
const $ = (id) => document.getElementById(id);
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

/* step response of (b1*s + b0) / (s^2 + a1*s + a0), controllable canonical form */
function sim(b1, b0, a1, a0, T, N) {
  const dt = T / N; let x1 = 0, x2 = 0; const out = new Float64Array(N + 1);
  for (let k = 0; k <= N; k++) {
    out[k] = b0 * x1 + b1 * x2;
    const d1 = x2, d2 = -a0 * x1 - a1 * x2 + 1;
    const m1 = x2 + 0.5 * dt * d2;
    const m2 = -a0 * (x1 + 0.5 * dt * d1) - a1 * (x2 + 0.5 * dt * d2) + 1;
    x1 += dt * m1; x2 += dt * m2;
    if (!isFinite(x1) || Math.abs(x1) > 1e9) { for (let j = k + 1; j <= N; j++) out[j] = NaN; break; }
  }
  return out;
}

function plot(cv, y, T, opts) {
  const o = Object.assign({ lo: null, hi: null, colour: css('--signal'), ref: 1, refLabel: null }, opts || {});
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  cv.width = w * dpr; cv.height = h * dpr;
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  const L = 38, R = 10, Tp = 12, Bm = 24, pw = w - L - R, ph = h - Tp - Bm;
  let lo = o.lo, hi = o.hi;
  const X = (i) => L + pw * i / (y.length - 1), Y = (v) => Tp + ph * (hi - v) / (hi - lo);
  g.strokeStyle = css('--grid'); g.lineWidth = 1;
  for (let i = 0; i <= 4; i++) { const yy = Tp + ph * i / 4; g.beginPath(); g.moveTo(L, yy); g.lineTo(L + pw, yy); g.stroke(); }
  for (let i = 0; i <= 4; i++) { const xx = L + pw * i / 4; g.beginPath(); g.moveTo(xx, Tp); g.lineTo(xx, Tp + ph); g.stroke(); }
  g.font = '10px "IBM Plex Mono",monospace'; g.fillStyle = css('--muted');
  g.textAlign = 'right'; g.textBaseline = 'middle';
  g.fillText(hi.toFixed(0), L - 5, Tp); g.fillText(lo.toFixed(0), L - 5, Tp + ph);
  g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('0', L + 2, Tp + ph + 4);
  g.textAlign = 'right'; g.fillText(T.toFixed(1) + ' s', L + pw, Tp + ph + 4);
  if (o.ref !== null && o.ref >= lo && o.ref <= hi) {
    g.strokeStyle = css('--muted'); g.setLineDash([4, 4]); g.globalAlpha = .75;
    g.beginPath(); g.moveTo(L, Y(o.ref)); g.lineTo(L + pw, Y(o.ref)); g.stroke();
    g.setLineDash([]); g.globalAlpha = 1;
    g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillStyle = css('--muted');
    g.fillText(o.refLabel || ('target ' + o.ref), L + pw - 4, Y(o.ref) - 3);
  }
  g.strokeStyle = o.colour; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath();
  let started = false;
  for (let i = 0; i < y.length; i++) {
    const v = y[i]; if (!isFinite(v)) break;
    const yy = Math.max(Tp - 2, Math.min(Tp + ph + 2, Y(v)));
    if (started) g.lineTo(X(i), yy); else { g.moveTo(X(i), yy); started = true; }
  }
  g.stroke();
}

function classify(z) {
  if (z < 0.05) return ['Undamped', 'The response rings without decaying — unstable, but bounded.'];
  if (z < 0.9) return ['Under-damped', 'Overshoots, then the oscillation decays.'];
  if (z < 1.1) return ['Critically damped', 'The fastest approach with no overshoot. This is what you are aiming for.'];
  return ['Over-damped', 'No overshoot, but slower than it needs to be.'];
}

function update() {
  const kp = Math.max(0.01, parseFloat($('kp').value) || 0.01);
  const kd = Math.max(0, parseFloat($('kd').value) || 0);
  const wn = Math.sqrt(A * kp), z = (B + A * kd) / (2 * wn);
  const os = z < 1 ? 100 * Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)) : 0;
  const kdc = (2 * wn - B) / A;
  const demand = kp * (90 * Math.PI / 180);
  $('oWn').textContent = wn.toFixed(1);
  $('oZ').textContent = z.toFixed(3);
  $('oOs').textContent = (z < 1 ? os.toFixed(1) + ' %' : '0 %');
  $('oKdc').textContent = kdc > 0 ? kdc.toFixed(3) : '0';
  $('oV').textContent = demand.toFixed(1) + ' V';
  const [name, txt] = classify(z);
  const over = demand > 8
    ? ` <strong style="color:var(--red)">The controller asks for ${demand.toFixed(1)}&nbsp;V at the step and the amplifier can only give 8&nbsp;V, so it saturates.</strong>`
    : '';
  $('verdict').innerHTML = `<strong>${name}.</strong> ${txt}${over}`;
  $('verdict').style.borderLeftColor = demand > 8 ? css('--red') : (z < 0.9 ? css('--amber') : css('--signal'));
  // derivative on measurement: no numerator zero
  const T = 1.2, N = 2000, y = sim(0, A * kp, B + A * kd, A * kp, T, N);
  const deg = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) deg[i] = -45 + 90 * y[i];
  let mx = -1e9; for (const v of y) if (isFinite(v) && v > mx) mx = v;
  plot($('calcCanvas'), deg, T, { ref: 45, refLabel: 'setpoint +45°', colour: css('--signal'),
                                  lo: -58, hi: Math.max(100, -45 + 90 * mx * 1.05) });
}

function link(numId, rangeId, scale) {
  const n = $(numId), r = $(rangeId);
  n.addEventListener('input', () => { r.value = Math.round((parseFloat(n.value) || 0) * scale); update(); });
  r.addEventListener('input', () => { n.value = (r.value / scale).toFixed(scale === 1000 ? 3 : 2); update(); });
}

const ROWS = [
  { h: 'Part 2 Stage A — proportional only' },
  { kp: 0.5, kd: 0 }, { kp: 1.0, kd: 0 }, { kp: 2.0, kd: 0 }, { kp: 4.0, kd: 0 },
  { h: 'Part 2 Stage B — Kp fixed at 2.0, derivative added' },
  { kp: 2.0, kd: 0.02 }, { kp: 2.0, kd: 0.06 }, { kp: 2.0, kd: 0.12 }, { kp: 2.0, kd: 0.25 },
  { h: 'Part 3 — integral action added to the best Part 2 set' },
  { kp: 2.0, kd: 0.12 },
];

export function initReference() {
  link('kp', 'kpR', 100); link('kd', 'kdR', 1000);
  const tb = document.querySelector('#gaintable tbody');
  ROWS.forEach((r) => {
    const tr = document.createElement('tr');
    if (r.h) { tr.className = 'stagehead'; tr.innerHTML = `<td colspan="6">${r.h}</td>`; tb.appendChild(tr); return; }
    const wn = Math.sqrt(A * r.kp), z = (B + A * r.kd) / (2 * wn);
    const os = z < 1 ? 100 * Math.exp(-Math.PI * z / Math.sqrt(1 - z * z)) : 0;
    const [name] = classify(z);
    const col = z < 0.9 ? 'var(--amber)' : 'var(--signal)';
    tr.innerHTML = `<td class="n">${r.kp.toFixed(1)}</td><td class="n">${r.kd.toFixed(2)}</td>
      <td class="n">${wn.toFixed(1)}</td><td class="n">${z.toFixed(3)}</td>
      <td class="n">${z < 1 ? os.toFixed(1) + ' %' : '0 %'}</td>
      <td class="pill" style="color:${col}">${name}</td>`;
    tb.appendChild(tr);
  });
  update();
  let rt;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(update, 150); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', update);
}

export { update as redrawReference };

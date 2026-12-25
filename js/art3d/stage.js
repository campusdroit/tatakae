// Met l'avatar 3D dans la page : images fixes (listes), personnages animés, et visionneuse d'exercice
// (rotation, vues, pause, ralenti, muscles, repères d'articulations). Chargé à la demande par js/art/figure.js.
import { prepare, paint, supported, project } from './engine.js';
import { MOVES, poseAt, duration, peak, propsOf, camOf } from './moves3d.js';
import { solve, sub, len, dot, norm } from './rig.js';
import { getAvatar } from '../art/avatar.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const isDark = () => document.documentElement.dataset.theme === 'dark';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DPR = () => Math.min(2, window.devicePixelRatio || 1);
const items = new Map(); // élément de la page → état
const views = new Map(); // exercice → réglages de la visionneuse, gardés tant que l'app est ouverte
let quality = 1; let raf = 0; let last = 0; let slow = 0; let failed = false; let onFail = () => {};
export const ready = () => supported() && !failed;
export const setFallback = (fn) => { onFail = fn; };

const see = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { for (const e of es) { const it = items.get(e.target); if (it) { it.visible = e.isIntersecting; if (it.visible) kick(it); } } }, { rootMargin: '120px' }) : null;

// ---------- Cadrage ----------
function camera(o, aspect, it) {
  const c = camOf(o.id); let cam;
  if (o.frame === 'bust') cam = { yaw: -17, pitch: 3, dist: 1.62, at: [0, 1.5, 0.01], fov: 17 };
  else if (o.frame === 'body') cam = { ...c, yaw: c.yaw * 0.7, dist: Math.max(3.55, c.dist * 0.86) * Math.max(1, 0.6 / aspect) };
  else cam = { ...c, dist: c.dist * Math.max(o.tight ? 0.9 : 1, (o.tight ? 0.98 : 1.04) / aspect) };
  if (it?.view) { cam.yaw += it.view.yaw; cam.pitch = clamp(cam.pitch + it.view.pitch, -4, 62); cam.dist /= it.view.zoom; }
  return cam;
}
const timeOf = (o) => (o.pose === 0 ? 0 : o.pose === 1 || o.pose == null ? peak(o.id) : o.pose * duration(o.id));
const lookKey = (a) => [a.body, a.skin, a.cut, a.hair, a.outfit, a.color].join();

// ---------- Images fixes : dessinées une à une, puis gardées ----------
const stills = new Map(); let pixels = 0; const queue = []; let busy = false;
function keep(k, c) { stills.set(k, c); pixels += c.width * c.height; for (const [kk, cc] of stills) { if (pixels < 14e6) break; if (kk === k) break; pixels -= cc.width * cc.height; stills.delete(kk); } }
const stillKey = (it) => [it.o.id, it.o.pose ?? 1, it.o.frame || '', it.o.tight ? 1 : 0, (it.o.muscles || []).join('.'), lookKey(it.look), it.w, it.h, isDark()].join('|');
function copy(it, c) { it.c.width = c.width; it.c.height = c.height; it.c.getContext('2d').drawImage(c, 0, 0); it.el.classList.add('on'); }
async function work() {
  if (busy) return; busy = true;
  try {
    while (queue.length) {
      const it = queue.shift(); it.queued = false; if (!it.el.isConnected || !size(it)) continue;
      const k = stillKey(it); if (it.done === k) continue; const hit = stills.get(k);
      if (hit) { copy(it, hit); it.done = k; continue; }
      const avatar = await prepare(it.look); const c = document.createElement('canvas'); c.width = it.w; c.height = it.h;
      if (paint(c, scene(it, avatar, timeOf(it.o)))) { keep(k, c); copy(it, c); it.done = k; }
      await new Promise((r) => { setTimeout(r, 0); });
    }
  } catch (e) { fail(e); } finally { busy = false; }
}
function fail(e) { console.info('Avatar 3D indisponible, dessin simple utilisé.', e?.message || e); failed = true; for (const [el, it] of items) { see?.unobserve(el); onFail(el, it.o); } items.clear(); }

function size(it) {
  const r = it.el.getBoundingClientRect(); const box = it.stageEl ? it.stageEl.getBoundingClientRect() : r; if (box.width < 2 || box.height < 2) return false;
  const d = DPR() * (it.live ? quality : 1); const w = Math.round(Math.min(1400, box.width * d)); const h = Math.round(Math.min(1400, box.height * d)); it.w = w; it.h = h; it.cw = box.width; it.ch = box.height; return true;
}
const weight = (o) => (o.muscles || []).map((m) => (Array.isArray(m) ? m : [m, 1])).concat((o.sec || []).map((m) => [m, 0.5]));
function scene(it, avatar, t) {
  const { o } = it; const show = it.view ? it.view.muscles : true;
  return { avatar, pose: poseAt(o.id, t), props: o.bare ? propsOf(o.id).filter((p) => ['cup', 'bowl', 'spoon'].includes(p[0])) : propsOf(o.id), cam: camera(o, it.w / it.h, it), muscles: show ? weight(o) : [], dark: isDark() || o.dark, pulse: 0.5 + 0.5 * Math.sin(performance.now() / 420), floor: o.frame === 'bust' ? false : undefined };
}
const kick = (it) => { if (it.live) { loop(); return; } if (!it.queued) { it.queued = true; queue.push(it); work(); } };

// ---------- Personnages animés ----------
function draw(it) {
  if (!it.avatar || !size(it)) return; if (it.c.width !== it.w || it.c.height !== it.h) { it.c.width = it.w; it.c.height = it.h; }
  const sc = scene(it, it.avatar, it.t); it.yaw = sc.cam.yaw; lastT.set(it.o.id, { t: it.t, at: performance.now() }); const r = paint(it.c, sc); if (!r) { it.avatar = null; wake(it); return; }
  it.el.classList.add('on'); if (it.over) cues(it, r); if (it.scrub && !it.scrubbing) { it.scrub.value = String(Math.round(((it.t % it.D) / it.D) * 1000)); it.scrub.style.setProperty('--p', `${(it.t % it.D) / it.D * 100}%`); }
}
async function wake(it) { if (it.waking) return; it.waking = true; try { it.avatar = await prepare(it.look); draw(it); loop(); } catch (e) { fail(e); } finally { it.waking = false; } }
function loop() { if (!raf) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = 0; const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now; let any = false; if (document.hidden) return;
  const t0 = performance.now(); let n = 0;
  for (const [el, it] of items) {
    if (!el.isConnected) { drop(el); continue; } if (!it.live || !it.visible) continue;
    if (!it.avatar) { wake(it); continue; }
    const playing = it.view ? it.view.play && !it.scrubbing : !calm.matches; const spin = it.view && Math.abs(it.view.to - it.view.yaw) > 0.3;
    if (spin) it.view.yaw += (it.view.to - it.view.yaw) * Math.min(1, dt * 9); else if (it.view) it.view.yaw = it.view.to;
    if (playing) { it.t += dt * (it.view?.slow ? 0.35 : 1); if (it.view && !it.view.loop && it.t >= it.D) { it.t = it.D - 0.001; it.view.play = false; sync(it); } }
    if (playing || spin || it.dirty) { it.dirty = false; draw(it); any = true; n += 1; }
  }
  // Appareil lent : on réduit d'abord la finesse, sans saccader
  if (n) { const ms = performance.now() - t0; slow = slow * 0.92 + (ms > 15 ? 1 : 0) * 0.08; if (slow > 0.55 && quality > 0.55) { quality -= 0.2; slow = 0; } }
  if (any) loop();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { last = performance.now(); loop(); } });
calm.addEventListener?.('change', () => loop());
let rs = 0; window.addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { for (const it of items.values()) { it.dirty = true; if (it.visible) kick(it); } }, 120); });

function drop(el) { see?.unobserve(el); items.delete(el); }

// ---------- Repères : articulations qui travaillent et trajet du mouvement ----------
const JOINTS = [['Genou', 'thigh_', 'calf_', 'foot_'], ['Coude', 'upperarm_', 'lowerarm_', 'hand_'], ['Hanche', 'spine_03', 'thigh_', 'calf_'], ['Épaule', 'spine_01', 'upperarm_', 'lowerarm_'], ['Cheville', 'calf_', 'foot_', 'ball_']];
const plans = new Map();
function plan(id, rig) {
  if (plans.has(id)) return plans.get(id); const at = (s, n, h) => s.P[rig.id[n.endsWith('_') ? n + h : n]]; const N = 28; const D = duration(id); const sols = Array.from({ length: N }, (_, i) => solve(rig, poseAt(id, (i / N) * D)));
  const ang = (s, j, h) => { const [a, b, c] = j.slice(1).map((n) => at(s, n, h)); if (!a || !b || !c) return 0; return (Math.acos(clamp(dot(norm(sub(a, b)), norm(sub(c, b))), -1, 1)) * 180) / Math.PI; };
  const list = JOINTS.map((j) => { const r = ['l', 'r'].map((h) => { const v = sols.map((s) => ang(s, j, h)); return Math.max(...v) - Math.min(...v); }); return { j, r, max: Math.max(...r) }; }).filter((x) => x.max > (x.j[0] === 'Cheville' ? 28 : 20)).sort((a, b) => b.max - a.max).slice(0, 3);
  const path = (f) => { const p = sols.map(f); let d = 0; for (let i = 1; i < p.length; i++) d += len(sub(p[i], p[i - 1])); return { p, d }; };
  const trails = [path((s) => s.hands.l.grip), path((s) => s.hands.r.grip), path((s) => s.feet.l.pos), path((s) => s.feet.r.pos), path((s) => s.P[rig.id.pelvis])].sort((a, b) => b.d - a.d); const out = { list, trail: trails[0].d > 0.35 ? trails[0].p : null, near: at }; plans.set(id, out); return out;
}
function cues(it, r) {
  const g = it.over.getContext('2d'); const d = DPR(); const w = Math.round(it.cw * d); const h = Math.round(it.ch * d); if (it.over.width !== w || it.over.height !== h) { it.over.width = w; it.over.height = h; } g.clearRect(0, 0, w, h); if (!it.view.cues) return;
  const { rig } = r; const pl = plan(it.o.id, rig); const css = getComputedStyle(it.el); const ink = css.getPropertyValue('--ink').trim() || '#222'; const paper = css.getPropertyValue('--surface').trim() || '#fff'; const hot = css.getPropertyValue('--coral').trim() || '#e54';
  const P = (p) => project(r, p, w, h);
  if (pl.trail) { g.beginPath(); pl.trail.concat([pl.trail[0]]).forEach((p, i) => { const [x, y] = P(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.setLineDash([1 * d, 6 * d]); g.lineCap = 'round'; g.lineWidth = 2.6 * d; g.strokeStyle = hot; g.globalAlpha = 0.75; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
  g.font = `600 ${12.5 * d}px ${css.fontFamily}`; g.textBaseline = 'middle'; const used = [];
  for (const { j, r: range } of pl.list) {
    const pts = ['l', 'r'].map((s) => pl.near(r.sol, j[2], s)); const even = Math.abs(range[0] - range[1]) < 12; const yaw = ((it.yaw ?? 0) * Math.PI) / 180; const front = pts.map((p) => Math.sin(yaw) * p[0] + Math.cos(yaw) * p[2]);
    const p = P(pts[even ? (front[0] >= front[1] ? 0 : 1) : range[0] > range[1] ? 0 : 1]);
    g.beginPath(); g.arc(p[0], p[1], 7.5 * d, 0, 7); g.fillStyle = paper; g.globalAlpha = 0.92; g.fill(); g.globalAlpha = 1; g.lineWidth = 2.6 * d; g.strokeStyle = hot; g.stroke(); g.beginPath(); g.arc(p[0], p[1], 2.4 * d, 0, 7); g.fillStyle = hot; g.fill();
    const tw = g.measureText(j[0]).width + 16 * d; const right = p[0] > w / 2 ? 1 : -1; let x = p[0] + right * 20 * d; if (right < 0) x -= tw; x = clamp(x, 6 * d, w - tw - 6 * d); let y = clamp(p[1], 18 * d, h - 18 * d); for (const u of used) if (Math.abs(u[1] - y) < 27 * d && x < u[0] + u[2] && x + tw > u[0]) y = u[1] + 28 * d; used.push([x, y, tw]);
    g.beginPath(); if (g.roundRect) g.roundRect(x, y - 12 * d, tw, 24 * d, 12 * d); else g.rect(x, y - 12 * d, tw, 24 * d); g.fillStyle = paper; g.globalAlpha = 0.94; g.fill(); g.globalAlpha = 1; g.fillStyle = ink; g.fillText(j[0], x + 8 * d, y + 0.5 * d);
  }
}

// ---------- Visionneuse ----------
function sync(it) {
  const v = it.view; it.el.querySelectorAll('[data-v3]').forEach((b) => { const k = b.dataset.v3; if (k === 'play') { b.classList.toggle('is-on', v.play); b.setAttribute('aria-label', v.play ? 'Mettre en pause' : 'Lire le mouvement'); } else if (['slow', 'loop', 'muscles', 'cues'].includes(k)) b.setAttribute('aria-pressed', String(!!v[k])); else if (k === 'view') { const base = camOf(it.o.id).yaw; b.setAttribute('aria-pressed', String(Math.abs((((v.to + base - Number(b.dataset.yaw)) % 360) + 540) % 360 - 180) < 2)); } });
}
function wire(it) {
  const { el } = it; const v = it.view; const cv = it.stageEl; let drag = null; const base = camOf(it.o.id).yaw;
  const turn = (yaw) => { const cur = v.to + base; let d = ((yaw - cur) % 360 + 540) % 360 - 180; if (d === -180) d = 180; v.to += d; if (calm.matches) v.yaw = v.to; it.dirty = true; sync(it); loop(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v3]'); if (!b) return; const k = b.dataset.v3; e.preventDefault();
    if (k === 'play') { if (!v.play && !v.loop && it.t >= it.D - 0.01) it.t = 0; v.play = !v.play; last = performance.now(); } else if (k === 'view') { turn(Number(b.dataset.yaw)); return; } else if (k === 'spin') { turn(v.to + base + 90); return; } else v[k] = !v[k];
    it.dirty = true; sync(it); loop();
  });
  cv.addEventListener('pointerdown', (e) => { if (e.target.closest('button,input')) return; drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; cv.setPointerCapture?.(e.pointerId); el.classList.add('grab'); });
  cv.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; v.yaw -= (e.clientX - drag.x) * 0.55; v.to = v.yaw; v.pitch = clamp(v.pitch + (e.clientY - drag.y) * 0.25, -14, 52); drag.x = e.clientX; drag.y = e.clientY; it.dirty = true; loop(); });
  const end = () => { if (!drag) return; drag = null; el.classList.remove('grab'); sync(it); }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('keydown', (e) => { const d = { ArrowLeft: 20, ArrowRight: -20 }[e.key]; if (d) { v.to += d; it.dirty = true; sync(it); loop(); e.preventDefault(); } else if (e.key === ' ') { v.play = !v.play; it.dirty = true; sync(it); loop(); e.preventDefault(); } });
  it.scrub = el.querySelector('input[type=range]'); if (it.scrub) { it.scrub.addEventListener('input', () => { it.scrubbing = true; it.t = (Number(it.scrub.value) / 1000) * it.D; it.scrub.style.setProperty('--p', `${it.scrub.value / 10}%`); it.dirty = true; loop(); }); it.scrub.addEventListener('change', () => { it.scrubbing = false; v.play = false; it.dirty = true; sync(it); loop(); }); }
  sync(it);
}

const lastT = new Map(); // reprise au même instant quand l'écran se redessine
export function hydrate(el, o) {
  if (items.has(el)) return; if (!Object.hasOwn(MOVES, o.id)) { onFail(el, o); return; } if (failed || !supported()) { onFail(el, o); return; }
  const it = { el, o, live: !!o.live, visible: !see, look: o.avatar || getAvatar(), D: duration(o.id), t: 0 }; items.set(el, it);
  it.stageEl = el.querySelector('.v3-stage'); it.c = document.createElement('canvas'); it.c.setAttribute('aria-hidden', 'true'); (it.stageEl || el).prepend(it.c);
  if (it.live) {
    const prev = lastT.get(o.id); it.t = prev && performance.now() - prev.at < 60000 ? prev.t : calm.matches ? peak(o.id) : 0;
  }
  if (o.viewer) {
    if (!views.has(o.id)) views.set(o.id, { yaw: 0, to: 0, pitch: 0, zoom: 1, play: !calm.matches, slow: false, loop: true, muscles: true, cues: false });
    it.view = views.get(o.id); it.over = document.createElement('canvas'); it.over.className = 'v3-over'; it.over.setAttribute('aria-hidden', 'true'); it.c.after(it.over); wire(it);
  }
  it.dirty = true; see?.observe(el);
  // Déjà dessiné pendant cette visite : affiché tout de suite, sans clignotement
  if (!it.live && size(it)) { const k = stillKey(it); const hit = stills.get(k); if (hit) { copy(it, hit); it.done = k; } }
  if (it.live) wake(it); else if (!see) kick(it);
}
export function repaint() { for (const [el, it] of items) { if (!el.isConnected) { drop(el); continue; } it.dirty = true; if (!it.o.avatar) it.look = getAvatar(); if (it.live) { it.avatar = null; wake(it); } else if (it.visible) kick(it); } }

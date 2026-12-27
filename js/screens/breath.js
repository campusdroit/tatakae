// Respiration guidée (27/12/2026) : le soleil monte quand on inspire, redescend plus lentement quand on expire.
// Règles à ne pas assouplir : jamais de souffle retenu, jamais de promesse (sommeil, stress, santé), arrêt possible à tout moment,
// consigne « vertiges : reviens à ton souffle normal » toujours visible. Noté comme la routine « Respiration du ventre » (js/data/care.js), sans doublon.
import { state, saveSettings, updateDay } from '../core/state.js';
import { today } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { toast, switchInput } from '../core/ui.js';
import { REFLECT } from '../core/brand.js';
import { beep, keepAwake, releaseAwake } from '../core/device.js';
import { PACES, TIMES, phaseAt, lengthOf } from '../core/breath.js';
import { app } from '../app.js';

let run = null; let timer = null;
const pref = () => { const b = state.settings.breath || {}; return { pace: PACES[b.pace] ? b.pace : 'calme', min: TIMES.includes(b.min) ? b.min : 3, sound: !!b.sound }; };
export const breathing = (params) => params?.[0] === 'respirer' && params[1] === 'go';
const ease = (p) => 0.5 - Math.cos(Math.PI * p) / 2;

const scene = (live) => `<div class="br-sky" aria-hidden="true"><i class="br-sun" id="br-sun" ${live ? '' : 'style="--p:.62"'}></i><svg class="br-sea" viewBox="0 0 400 150" preserveAspectRatio="none"><path class="a" d="M0 34C70 8 130 12 200 30S330 56 400 26V150H0Z"/><path class="b" d="M0 66C90 40 150 52 220 62S340 78 400 58V150H0Z"/></svg><svg class="br-refl" viewBox="14 64 76 30">${REFLECT.map((d) => `<path d="${d}"/>`).join('')}</svg></div>`;
const seg = (a, list, cur) => `<div class="segmented">${list.map(([v, l]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${String(v) === String(cur)}">${l}</button>`).join('')}</div>`;

export function breathView(params) {
  if (breathing(params)) return playView(); const p = pref(); const [, , a, b] = PACES[p.pace];
  return page(banner({ tone: 'dusk', back: 'bien-etre', title: 'Respirer', sub: 'Quelques minutes de calme, assis ou allongé.' }), `<div class="narrow"><section class="sec lift">${scene(false)}
    <h3 class="mini-h">Rythme</h3><div class="list">${Object.entries(PACES).map(([k, [n, s, x, y]]) => `<button class="list-item" data-a="brPace" data-v="${k}" aria-pressed="${k === p.pace}"><span class="grow"><span class="nm">${n}</span><br><span class="subtle">${s} : inspire ${x} s, expire ${y} s</span></span>${k === p.pace ? icon('check') : ''}</button>`).join('')}</div>
    <h3 class="mini-h">Durée</h3>${seg('brMin', TIMES.map((m) => [m, `${m} min`]), p.min)}
    <div class="row between" style="margin-top:var(--sp-4)"><span class="grow">Un son doux à chaque souffle<br><span class="subtle">Pour fermer les yeux</span></span>${switchInput('brSound', p.sound, 'Un son à chaque souffle')}</div>
    <button class="btn block" style="margin-top:var(--sp-4)" data-a="brGo">${icon('play')} Commencer</button></section>
    ${sec('Bon à savoir', `<p class="muted">Respire par le nez si c’est confortable, sans remplir à fond. ${a + b} secondes par souffle, c’est un repère : suis ton rythme s’il est différent.</p><p class="muted" style="margin:0">Des vertiges ou des picotements ? Arrête et reviens à ton souffle normal.</p><a class="txt-btn" href="#/bien-etre/comprendre/f/respiration">Comprendre la respiration ${icon('right')}</a>`)}</div>`);
}
function playView() {
  const p = pref(); if (!run) run = { pace: p.pace, total: lengthOf(p.min, p.pace), sound: p.sound, at: Date.now() + 4000, held: null, over: false };
  if (run.over) return `<div class="rt-play"><div class="rt-end">${icon('sun')}<h1>C’est fini</h1><p class="muted">Reste un instant comme ça, si tu veux.</p><button class="btn block" data-a="brDone">J’ai terminé</button><button class="txt-btn" data-a="brQuit">Fermer sans noter</button></div></div>`;
  return `<div class="rt-play br-play"><div class="rt-top"><button class="tb" data-a="brQuit" aria-label="Arrêter">${icon('x')}</button><span class="grow subtle">${PACES[run.pace][0]}</span><span class="subtle num" id="br-left" role="timer"></span></div>
    ${scene(true)}<div class="rt-txt"><h1 id="br-say" aria-live="polite">Installe-toi</h1><p id="br-n" class="num"></p></div>
    <div class="rt-foot"><div class="rt-btns"><button class="rt-main" data-a="brPause" aria-label="${run.held ? 'Reprendre' : 'Pause'}">${icon(run.held ? 'play' : 'pause')}</button></div><p class="hint">Vertiges ou picotements : reviens à ton souffle normal.</p></div></div>`;
}
function frame() {
  if (!run || run.over || run.held) return; const s = (Date.now() - run.at) / 1000; const say = document.getElementById('br-say'); const sun = document.getElementById('br-sun'); if (!say || !sun) return;
  if (s >= run.total) { run.over = true; stopLoop(); if (run.sound) beep(392, 900); app.refresh(); return; }
  const left = Math.ceil(run.total - Math.max(0, s)); document.getElementById('br-left').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const x = s < 0 ? null : phaseAt(s, run.pace); const word = !x ? 'Installe-toi' : x.up ? 'Inspire' : 'Expire';
  if (say.textContent !== word) { say.textContent = word; if (x && run.sound) beep(x.up ? 330 : 262, 700); } document.getElementById('br-n').textContent = x ? x.left : 'On commence dans un instant'; sun.style.setProperty('--p', x ? ease(x.p).toFixed(3) : 0);
}
function stopLoop() { clearInterval(timer); timer = null; }
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function breathMount(params) { if (!breathing(params)) { breathStop(); return; } if (run?.over) return; keepAwake(); stopLoop(); frame(); timer = setInterval(frame, calm() ? 250 : 40); }
export function breathStop() { stopLoop(); if (run) { releaseAwake(); run = null; } }
const quit = () => { breathStop(); app.back('bien-etre/respirer'); }; const set = async (v) => { await saveSettings({ breath: { ...pref(), ...v } }); app.refresh(); };
export const breathActions = {
  brPace: (el) => set({ pace: el.dataset.v }), brMin: (el) => set({ min: Number(el.dataset.v) }),
  brGo() { run = null; app.go('bien-etre/respirer/go'); },
  brPause() { if (run.held) { run.at += Date.now() - run.held; run.held = null; } else run.held = Date.now(); app.refresh(); },
  brQuit: quit,
  async brDone() { await updateDay(today(), (x) => { x.care = [...new Set([...(x.care || []), 'souffle'])]; }); toast('Noté'); quit(); },
};
export const breathChanges = { brSound: (el) => set({ sound: el.checked }) };

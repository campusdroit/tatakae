// « À découvrir » : les recettes trouvées par Armin, et les vidéos que la personne lui transmet.
// Rien n'entre au catalogue sans un geste. Règles et contrôles dans js/core/found.js.
// L'app n'a pas de serveur : ses choix et ses liens partent dans un e-mail qu'elle s'envoie à elle-même.
import { empty } from '../art/blank.js';
import { state, saveFound, saveFeed, numbersOn } from '../core/state.js';
import { today, longDate, diffDays } from '../core/dates.js';
import { icon } from '../core/icons.js';
import { banner, page, sec } from '../core/layout.js';
import { esc, toast, openSheet, plural } from '../core/ui.js';
import { plate } from '../art/plates.js';
import { R, isFor } from '../data/recipes.js';
import { timeOf, lacking, canCook } from '../data/gear.js';
import { recipeNut } from '../core/intake.js';
import { catNames } from '../core/library.js';
import { me } from '../core/account.js';
import * as F from '../core/found.js';
import { app } from '../app.js';

let asked = 0; // dernier essai de téléchargement
// Même adresse que l'app, aucune donnée envoyée. Hors ligne : la dernière copie reste affichée.
async function pull(force = false) {
  if (!force && Date.now() - asked < 36e5) return false; asked = Date.now();
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 8000);
  try {
    const r = await fetch(`${F.FEED}?t=${Math.floor(Date.now() / 6e4)}`, { cache: 'no-cache', signal: c.signal }); if (!r.ok) return false;
    const feed = F.readFeed(await r.json()); if (!feed || JSON.stringify(feed) === JSON.stringify(state.feed)) return false;
    await saveFeed(feed); return true;
  } catch (e) { return false; } finally { clearTimeout(t); }
}
const refresh = () => pull().then((x) => { if (x && /^nutrition\/(decouvrir|recettes)$/.test(app.current.path)) app.refresh(); });
const list = () => F.waiting(state.feed, state.found).map((r) => R[r.id]).filter(Boolean);
export const discoverHint = () => { refresh(); const n = list().length; return n ? `${plural(n, 'nouvelle recette', 'nouvelles recettes')}` : 'Les trouvailles d’Armin'; };

// Ce qui s'est vraiment passé, jamais « active » par principe
function status() {
  const last = state.feed && F.lastRun(state.feed); if (!last) return 'La veille d’Armin n’a pas encore fait de passage.';
  const old = diffDays(last.date, today()); const what = last.found ? plural(last.found, 'recette proposée', 'recettes proposées') : last.searched ? 'rien retenu' : 'pas de recherche, des recettes t’attendaient déjà';
  return `Dernier passage : ${longDate(last.date).toLowerCase()}, ${what}.${old > 9 ? ' Rien depuis : la veille est peut-être arrêtée.' : ''}`;
}
const LINK = { incomplete: 'À compléter : lien court', ready: 'À envoyer à Armin', sent: 'Transmis, pas encore traité', missing: 'Infos manquantes', done: 'Traité', known: 'Traité' };
function linkRow(l) {
  const s = F.linkState(l, state.feed); const why = s.k === 'incomplete' ? 'Armin ne peut pas ouvrir ce lien. Colle la légende de la vidéo.' : s.need || '';
  const main = `<span class="thumb ${['missing', 'incomplete'].includes(s.k) ? 'sun' : 'sage'}">${icon(['done', 'known'].includes(s.k) ? 'check' : ['missing', 'incomplete'].includes(s.k) ? 'info' : 'clock')}</span><span class="grow"><span class="nm">${esc(/@[\w.-]+/.exec(l.url)?.[0] || 'Vidéo TikTok')}</span><br><span class="subtle">${LINK[s.k]}${why ? `. ${esc(why)}` : ''}</span></span>`;
  return s.recipe && R[s.recipe] ? `<a class="list-item" href="#/nutrition/recette/${s.recipe}">${main}${icon('right', 'chev')}</a>` : `<button class="list-item" data-a="tkEdit" data-id="${esc(l.id)}">${main}${icon('edit', 'chev')}</button>`;
}
function card(r) {
  const n = recipeNut(r.id); const k = state.profile.kitchen;
  return `<a class="list-item" href="#/nutrition/recette/${r.id}">${plate(r.id)}<span class="grow"><span class="nm">${esc(r.name)}</span><br><span class="subtle num">${timeOf(r, k)} min, ${esc(catNames(r)[0] || '')}${numbersOn() ? `, env. ${Math.round(n.kcal / 10) * 10} kcal et ${Math.round(n.prot)} g de protéines` : ''}</span>${isFor(r, state.profile) ? '' : `<br><span class="subtle">${canCook(r, k) ? 'Contient un aliment que tu évites' : `Demande : ${lacking(r, k)}`}</span>`}</span>${icon('right', 'chev')}</a>`;
}
export function discoverView() {
  refresh(); const l = list(); const send = F.toSend(state.feed, state.found); const n = send.links.length + send.added.length + send.gone.length; const links = [...state.found.links].reverse();
  return page(banner({ tone: 'sage', back: 'nutrition/recettes', title: 'À découvrir', sub: 'Des recettes repérées sur TikTok par Armin. Tu gardes, ou tu écartes.' }), `
    ${sec(l.length ? plural(l.length, 'recette à regarder', 'recettes à regarder') : '', l.length ? `<div class="list">${l.map(card).join('')}</div><p class="hint" style="margin-top:var(--sp-3)">${esc(status())}</p>` : empty(esc(status()), { art: 'loupe' }))}
    ${n ? sec('Prévenir Armin', `<p class="muted">${[send.links.length ? plural(send.links.length, 'lien', 'liens') : '', send.added.length + send.gone.length ? plural(send.added.length + send.gone.length, 'choix', 'choix') : ''].filter(Boolean).join(' et ')} à lui transmettre. Sans nouvelles de toi, il s’arrête à ${F.MAX} recettes en attente.</p><button class="btn block" style="margin-top:var(--sp-3)" data-a="tkSend">${icon('upload')} Envoyer à Armin</button>`) : ''}
    ${sec('Une vidéo vue par toi', `<p class="muted">Armin la traite en premier, à son ${state.feed ? 'prochain passage du mercredi' : 'premier passage'}.</p><button class="btn ${n ? 'secondary ' : ''}block" style="margin-top:var(--sp-3)" data-a="tkAdd">${icon('plus')} Ajouter un lien TikTok</button>${links.length ? `<div class="list" style="margin-top:var(--sp-3)">${links.map(linkRow).join('')}</div>` : ''}<p class="hint" style="margin:var(--sp-3) 0 0">Armin lit les légendes retrouvées par un moteur de recherche. TikTok ne le laisse pas ouvrir ses pages : il ne regarde pas les vidéos.</p>`)}`);
}

// ---------- Dans la fiche ----------
export const choiceBlock = (r) => `<button class="btn block" style="margin-top:var(--sp-4);max-width:420px" data-a="tkKeep" data-id="${r.id}">${icon('plus')} Ajouter à mes recettes</button><button class="btn secondary block" style="margin-top:var(--sp-3);max-width:420px" data-a="tkDrop" data-id="${r.id}">Écarter</button>`;
export function sourceBlock(r) {
  if (!r.src) return ''; const s = r.src; const mine = r.ingredients.map((x, i) => [x[2], r.from[i]]).filter(([, f]) => f !== 'v'); const got = state.found.got[r.id];
  return sec('D’où vient cette recette', `<p>Vidéo de ${esc(s.author)}. ${s.read === 'person' ? 'Écrite avec les informations que tu as données.' : 'Écrite d’après la légende. La vidéo n’a pas été visionnée.'}</p><a class="txt-btn" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${icon('play')} Voir la vidéo sur TikTok</a>
    <p><b>Portions.</b> ${s.servings ? `${s.servings} dans la vidéo, ${r.servings} ici.` : `Non précisées dans la vidéo. ${r.servings} proposée${r.servings > 1 ? 's' : ''} par Armin.`}</p>
    ${mine.length ? `<p style="margin-bottom:0"><b>Quantités proposées ou adaptées par Armin</b></p><ul class="dots">${mine.map(([n, f]) => `<li>${esc(n)} : ${esc(f)}</li>`).join('')}</ul>` : '<p>Les quantités sont celles de la vidéo.</p>'}
    ${s.missing.length ? `<p style="margin-bottom:0"><b>Ce que la vidéo ne dit pas</b></p><ul class="dots">${s.missing.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${r.side ? `<p><b>Pour bien caler.</b> ${esc(r.side)}</p>` : ''}
    <p class="hint">Les valeurs nutritionnelles sont calculées par l’app avec la table Ciqual de l’Anses, pas reprises de la vidéo.</p>
    ${got && !got.off ? `<button class="txt-btn" data-a="tkDrop" data-id="${r.id}">${icon('minus')} Retirer de mes recettes</button>` : ''}`);
}

// ---------- Gestes ----------
const without = (o, id) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== id));
function linkSheet(old, start = '') {
  const s0 = old ? F.linkState(old, state.feed) : null; const val = (id) => document.getElementById(id)?.value.trim() || '';
  const sheet = openSheet({ title: old ? 'Compléter cette vidéo' : 'Ajouter un lien TikTok', body: () => `<div class="field"><label for="tk-u">Lien de la vidéo</label><input id="tk-u" class="input" type="url" inputmode="url" autocomplete="off" placeholder="https://www.tiktok.com/…" value="${esc(old?.url || start)}" ${old ? 'readonly' : ''}></div>
      ${s0?.need ? `<p class="note sun">${icon('info')}<span>${esc(s0.need)}</span></p>` : ''}
      <div class="field"><label for="tk-t">Légende, ingrédients ou étapes</label><textarea id="tk-t" class="input" rows="6" maxlength="1500" placeholder="Colle ici le texte sous la vidéo, ou note ce que tu as vu">${esc(old?.text || '')}</textarea></div>
      <p class="hint">Très utile : Armin ne peut pas ouvrir TikTok. Avec un lien court (vm.tiktok.com), ce texte est indispensable.</p>
      <button class="btn block" style="margin-top:var(--sp-3)" data-a="ok">Enregistrer</button>${old ? `<button class="txt-btn" data-a="del">${icon('trash')} Retirer ce lien</button>` : ''}`,
  actions: {
    ok: async () => {
      const p = old || F.parseLink(val('tk-u')); if (!p) { toast('Ce lien ne ressemble pas à une vidéo TikTok', 'info'); return; }
      if (!old && state.found.links.some((l) => l.id === p.id)) { toast('Ce lien est déjà dans ta liste', 'info'); return; }
      const ans = (state.feed?.links || []).find((l) => l.id === p.id); const text = val('tk-t').slice(0, 1500); if (old && text === (old.text || '')) { sheet.close(); return; }
      const rec = { id: p.id, url: p.url, short: p.short, text, at: Date.now(), sent: null, ...(ans?.status === 'missing' && text ? { redo: ans.at } : {}) };
      await saveFound({ links: old ? state.found.links.map((l) => (l.id === old.id ? rec : l)) : [...state.found.links, rec] }); sheet.close(); app.refresh();
      const k = F.linkState(rec, state.feed).k; toast(k === 'incomplete' ? 'Gardé. Il manque la légende pour l’envoyer' : k === 'ready' ? 'Gardé. Touche « Envoyer à Armin » quand tu as fini' : 'Gardé');
    },
    del: async () => { const back = state.found.links; await saveFound({ links: back.filter((l) => l.id !== old.id) }); sheet.close(); app.refresh(); toast('Lien retiré', 'check', { label: 'Annuler', run: async () => { await saveFound({ links: back }); app.refresh(); } }); },
  } });
}
function sendSheet() {
  const s = F.toSend(state.feed, state.found); const text = F.message(s); const to = me()?.email || '';
  const sheet = openSheet({ title: 'Envoyer à Armin', body: `<p class="muted" style="margin-top:0">Un e-mail déjà rédigé, que tu t’envoies à toi-même. Utilise ton adresse Gmail, la même pour l’envoi et la réception : c’est là qu’Armin le cherche le mercredi.</p>
    <pre class="small" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:30vh;overflow:auto">${esc(text)}</pre>
    <a class="btn block" style="margin-top:var(--sp-3)" href="mailto:${encodeURIComponent(to).replace('%40', '@')}?subject=${encodeURIComponent(F.SUBJECT)}&body=${encodeURIComponent(text)}">${icon('upload')} Ouvrir l’e-mail</a>
    <div class="grid-2" style="margin-top:var(--sp-3)"><button class="btn secondary" data-a="copy">Copier le texte</button><button class="btn secondary" data-a="sent">${icon('check')} C’est envoyé</button></div>
    <p class="hint">Objet : « ${F.SUBJECT} ». L’app ne peut pas vérifier l’envoi : touche « C’est envoyé » une fois parti.</p>`,
  actions: {
    copy: async () => { try { await navigator.clipboard.writeText(text); toast('Texte copié'); } catch (e) { toast('Copie impossible ici : sélectionne le texte', 'info'); } },
    sent: async () => { const t = Date.now(); const ids = new Set(s.links.map((l) => l.id)); await saveFound({ links: state.found.links.map((l) => (ids.has(l.id) ? { ...l, sent: t } : l)), told: { ...state.found.told, ...Object.fromEntries([...s.added, ...s.gone].map((id) => [id, t])) } }); sheet.close(); toast('C’est noté. Armin le lira mercredi'); app.refresh(); },
  } });
}
export const discoverActions = {
  tkAdd: () => linkSheet(null), tkEdit: (el) => linkSheet(state.found.links.find((l) => l.id === el.dataset.id)), tkSend: sendSheet,
  async tkKeep(el) {
    const { id } = el.dataset; const r = R[id]; if (!r) return; const old = state.found;
    await saveFound({ got: { ...old.got, [id]: { at: Date.now(), rec: F.pickFields(r) } }, out: without(old.out, id) }); toast('Ajoutée à tes recettes'); app.refresh();
  },
  async tkDrop(el) {
    const { id } = el.dataset; const old = state.found; const got = old.got[id]; const name = R[id]?.name || '';
    // Une recette déjà ajoutée reste lisible dans les menus et le suivi qui la citent : elle n'est simplement plus proposée
    await saveFound(got ? { got: { ...old.got, [id]: { ...got, off: true } } } : { out: { ...old.out, [id]: { at: Date.now(), name } } });
    if (got) app.refresh(); else app.go('nutrition/decouvrir');
    toast(got ? 'Retirée de tes recettes' : 'Recette écartée', 'check', { label: 'Annuler', run: async () => { await saveFound(got ? { got: { ...state.found.got, [id]: got } } : { out: without(state.found.out, id) }); app.refresh(); } });
  },
};
